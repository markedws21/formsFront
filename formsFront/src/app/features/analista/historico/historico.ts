import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { mensajeDeError } from '../../../core/http/api-error.util';
import {
  ESTADOS,
  EstadoRq,
  FiltrosMisRq,
  MisRequerimientos,
  NOMBRE_ESTADO,
  NOMBRE_TIPO,
  TipoRq,
  TIPOS,
} from '../../../core/models/requerimiento.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { guardarDescarga } from '../../../shared/util/archivos.util';
import { aIsoFecha } from '../../../shared/util/fecha.util';
import { ResumenEstados } from '../../../shared/resumen-estados/resumen-estados';
import { TablaRq } from '../../../shared/tabla-rq/tabla-rq';

/** Histórico completo de RQ del analista, con filtros y exportación a Excel. */
@Component({
  selector: 'app-historico',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    ResumenEstados,
    TablaRq,
  ],
  templateUrl: './historico.html',
  styleUrl: './historico.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Historico implements OnInit {
  private readonly servicio = inject(RequerimientoService);
  private readonly snackBar = inject(MatSnackBar);

  /** Estado inicial desde ?estado= (por ejemplo, al venir desde Inicio). */
  readonly estadoInicial = input<EstadoRq | undefined>(undefined, { alias: 'estado' });

  protected readonly estados = ESTADOS;
  protected readonly tipos = TIPOS;
  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly nombreTipo = NOMBRE_TIPO;

  protected readonly filtros = inject(NonNullableFormBuilder).group({
    estado: [null as EstadoRq | null],
    tipo: [null as TipoRq | null],
    desde: [null as Date | null],
    hasta: [null as Date | null],
  });

  protected readonly datos = signal<MisRequerimientos | null>(null);
  protected readonly cargando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const estado = this.estadoInicial();
    if (estado && ESTADOS.includes(estado)) this.filtros.controls.estado.setValue(estado);
    this.buscar();
  }

  protected buscar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.misRq(this.filtrosApi()).subscribe({
      next: (d) => {
        this.datos.set(d);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }

  protected limpiar(): void {
    this.filtros.reset();
    this.buscar();
  }

  protected filtrarPorEstado(estado: EstadoRq): void {
    const actual = this.filtros.controls.estado.value;
    this.filtros.controls.estado.setValue(actual === estado ? null : estado);
    this.buscar();
  }

  protected exportar(): void {
    this.exportando.set(true);
    this.servicio.exportarMisRq(this.filtrosApi()).subscribe({
      next: (resp) => {
        guardarDescarga(resp, 'historico-rq.xlsx');
        this.exportando.set(false);
      },
      error: (e) => {
        this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 });
        this.exportando.set(false);
      },
    });
  }

  private filtrosApi(): FiltrosMisRq {
    const { estado, tipo, desde, hasta } = this.filtros.getRawValue();
    return { estado, tipo, desde: aIsoFecha(desde), hasta: aIsoFecha(hasta) };
  }
}
