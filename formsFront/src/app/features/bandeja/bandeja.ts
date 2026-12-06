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
  Pagina,
  PLATAFORMAS,
  RequerimientoResumen,
  TIPOS,
} from '../../core/models/requerimiento.model';
import { Usuario } from '../../core/models/usuario.model';
import { RequerimientoService } from '../../core/requerimientos/requerimiento.service';
import { UsuarioService } from '../../core/usuarios/usuario.service';
import { EstadoChip } from '../../shared/estado-chip/estado-chip';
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

  private peticion?: Subscription;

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
    // El código se busca mientras se escribe; el resto de filtros al cambiar.
    const { codigo, ...resto } = this.filtros.controls;
    codigo.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.irAPrimeraPagina());
    merge(...Object.values(resto).map((c): Observable<unknown> => c.valueChanges))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.irAPrimeraPagina());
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
    const { codigo, estado, tipo, plataforma, paisId, responsableId, desde, hasta, soloMios } =
      ESTADO_BANDEJA_INICIAL;
    this.filtros.setValue(
      { codigo, estado, tipo, plataforma, paisId, responsableId, desde, hasta, soloMios },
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
      responsableId: this.esCoordinador ? v.responsableId : v.soloMios ? (this.auth.usuario()?.id ?? null) : null,
      desde: aIsoFecha(v.desde),
      hasta: aIsoFecha(v.hasta),
    };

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
}
