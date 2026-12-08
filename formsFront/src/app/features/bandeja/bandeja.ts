import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, merge, Observable, Subscription } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { CatalogoService } from '../../core/catalogos/catalogo.service';
import { mensajeDeError } from '../../core/http/api-error.util';
import { Catalogo } from '../../core/models/catalogo.model';
import {
  ESTADOS,
  FiltrosBandeja,
  NOMBRE_ESTADO,
  NOMBRE_PRIORIDAD,
  NOMBRE_TIPO,
  EstadoRq,
  Pagina,
  ResumenBandeja,
  PLATAFORMAS,
  RequerimientoResumen,
  TIPOS,
} from '../../core/models/requerimiento.model';
import { Usuario } from '../../core/models/usuario.model';
import { RequerimientoService } from '../../core/requerimientos/requerimiento.service';
import { UsuarioService } from '../../core/usuarios/usuario.service';
import { EstadoChip } from '../../shared/estado-chip/estado-chip';
import { ResumenEstados } from '../../shared/resumen-estados/resumen-estados';
import { aIsoFecha } from '../../shared/util/fecha.util';
import { BandejaFiltrosStore, ESTADO_BANDEJA_INICIAL } from './bandeja-filtros.store';

@Component({
  selector: 'app-bandeja',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatSortModule,
    MatTableModule,
    EstadoChip,
    ResumenEstados,
  ],
  templateUrl: './bandeja.html',
  styleUrl: './bandeja.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Bandeja implements OnInit {
  private readonly servicio = inject(RequerimientoService);
  private readonly router = inject(Router);
  private readonly store = inject(BandejaFiltrosStore);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  protected readonly esCoordinador = this.auth.tieneRol('COORDINADOR');
  protected readonly estados = ESTADOS;
  protected readonly tipos = TIPOS;
  protected readonly plataformas = PLATAFORMAS;
  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly nombreTipo = NOMBRE_TIPO;
  protected readonly columnas = [
    'codigo',
    'tipo',
    'plataforma',
    'pais',
    'descripcion',
    'estado',
    'prioridad',
    'responsable',
    'fechaRegistro',
  ];

  private readonly inicial = this.store.estado();

  protected readonly filtros = inject(NonNullableFormBuilder).group({
    codigo: [this.inicial.codigo],
    estado: [this.inicial.estado],
    tipo: [this.inicial.tipo],
    plataforma: [this.inicial.plataforma],
    paisId: [this.inicial.paisId],
    responsableId: [this.inicial.responsableId],
    sinAsignar: [this.inicial.sinAsignar],
    desde: [this.inicial.desde],
    hasta: [this.inicial.hasta],
    soloMios: [this.inicial.soloMios],
  });

  protected readonly page = signal(this.inicial.page);
  protected readonly size = signal(this.inicial.size);
  protected readonly sortActivo = signal(this.inicial.sortActivo);
  protected readonly sortDireccion = signal(this.inicial.sortDireccion);

  protected readonly pagina = signal<Pagina<RequerimientoResumen> | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly paises = signal<Catalogo[]>([]);
  protected readonly desarrolladores = signal<Usuario[]>([]);
  protected readonly resumen = signal<ResumenBandeja | null>(null);

  private peticion?: Subscription;
  private peticionResumen?: Subscription;
  private claveResumen = '';

  constructor() {
    inject(CatalogoService)
      .listar('paises')
      .subscribe((p) => this.paises.set(p));
    if (this.esCoordinador) {
      inject(UsuarioService)
        .listar('DESARROLLADOR')
        .subscribe((u) => this.desarrolladores.set(u));
    }
  }

  ngOnInit(): void {
    const { codigo, ...resto } = this.filtros.controls;
    codigo.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.irAPrimeraPagina());
    merge(...Object.values(resto).map((c): Observable<unknown> => c.valueChanges))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.irAPrimeraPagina());
    merge(resto.responsableId.valueChanges, resto.soloMios.valueChanges)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const { responsableId, soloMios, sinAsignar } = this.filtros.getRawValue();
        const asignado = this.esCoordinador ? responsableId !== null : soloMios;
        if (sinAsignar && asignado) this.filtros.controls.sinAsignar.setValue(false, { emitEvent: false });
      });
    this.cargar();
  }

  protected cambiarPagina(e: PageEvent): void {
    this.page.set(e.pageIndex);
    this.size.set(e.pageSize);
    this.cargar();
  }

  protected ordenar(s: Sort): void {
    this.sortActivo.set(s.direction ? s.active : 'fechaRegistro');
    this.sortDireccion.set(s.direction || 'desc');
    this.irAPrimeraPagina();
  }

  protected limpiar(): void {
    const { codigo, estado, tipo, plataforma, paisId, responsableId, sinAsignar, desde, hasta, soloMios } =
      ESTADO_BANDEJA_INICIAL;
    this.filtros.setValue(
      { codigo, estado, tipo, plataforma, paisId, responsableId, sinAsignar, desde, hasta, soloMios },
      { emitEvent: false },
    );
    this.irAPrimeraPagina();
  }

  protected readonly tarjetaActiva = (): EstadoRq | 'SIN_ASIGNAR' | null =>
    this.filtros.controls.sinAsignar.value ? 'SIN_ASIGNAR' : this.filtros.controls.estado.value;

  protected filtrarEstado(estado: EstadoRq | null): void {
    const { estado: control, sinAsignar } = this.filtros.controls;
    const nuevo = !sinAsignar.value && control.value === estado ? null : estado;
    this.filtros.patchValue({ estado: nuevo, sinAsignar: false }, { emitEvent: false });
    this.irAPrimeraPagina();
  }

  protected filtrarSinAsignar(): void {
    const activo = !this.filtros.controls.sinAsignar.value;
    this.filtros.patchValue(
      activo
        ? { sinAsignar: true, estado: null, responsableId: null, soloMios: false }
        : { sinAsignar: false },
      { emitEvent: false },
    );
    this.irAPrimeraPagina();
  }

  protected abrir(rq: RequerimientoResumen): void {
    this.router.navigate(['/requerimientos', rq.id]);
  }

  protected nombrePrioridad(rq: RequerimientoResumen): string {
    return rq.prioridad ? NOMBRE_PRIORIDAD[rq.prioridad] : '—';
  }

  protected tipoDe(rq: RequerimientoResumen): string {
    return NOMBRE_TIPO[rq.tipo];
  }

  private irAPrimeraPagina(): void {
    this.page.set(0);
    this.cargar();
  }

  protected cargar(): void {
    const v = this.filtros.getRawValue();
    this.store.estado.set({
      ...v,
      page: this.page(),
      size: this.size(),
      sortActivo: this.sortActivo(),
      sortDireccion: this.sortDireccion(),
    });

    const filtros: FiltrosBandeja = {
      codigo: v.codigo.trim() || null,
      estado: v.estado,
      tipo: v.tipo,
      plataforma: v.plataforma,
      paisId: v.paisId,
      responsableId: v.sinAsignar
        ? null
        : this.esCoordinador
          ? v.responsableId
          : v.soloMios
            ? (this.auth.usuario()?.id ?? null)
            : null,
      sinAsignar: (this.esCoordinador && v.sinAsignar) || null,
      desde: aIsoFecha(v.desde),
      hasta: aIsoFecha(v.hasta),
    };

    this.cargarResumen(filtros);

    this.peticion?.unsubscribe();
    this.cargando.set(true);
    this.error.set(null);
    this.peticion = this.servicio
      .bandeja(filtros, {
        page: this.page(),
        size: this.size(),
        sort: `${this.sortActivo()},${this.sortDireccion()}`,
      })
      .subscribe({
        next: (p) => {
          this.pagina.set(p);
          this.cargando.set(false);
        },
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.cargando.set(false);
        },
      });
  }

  private cargarResumen(filtros: FiltrosBandeja): void {
    const { estado: _estado, sinAsignar: _sinAsignar, ...base } = filtros;
    const clave = JSON.stringify(base);
    if (clave === this.claveResumen && this.resumen()) return;
    this.claveResumen = clave;
    this.peticionResumen?.unsubscribe();
    this.peticionResumen = this.servicio.resumenBandeja(base).subscribe({
      next: (r) => this.resumen.set(r),
      error: () => this.resumen.set(null),
    });
  }

  protected recargar(): void {
    this.claveResumen = '';
    this.cargar();
  }
}
