import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Subscription } from 'rxjs';
import { CatalogoService } from '../../../core/catalogos/catalogo.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { Catalogo } from '../../../core/models/catalogo.model';
import { Indicadores as IndicadoresDto } from '../../../core/models/reporte.model';
import { ESTADOS, EstadoRq, NOMBRE_ESTADO } from '../../../core/models/requerimiento.model';
import { ReporteService } from '../../../core/reportes/reporte.service';
import { aIsoFecha } from '../../../shared/util/fecha.util';

/** La barra más larga ocupa el 80 % de la pista; el resto queda para la etiqueta de valor. */
const ESCALA = 80;

interface BarraEstado {
  estado: EstadoRq;
  nombre: string;
  cantidad: number;
  porcentaje: number;
  ancho: number;
}

interface BarraCarga {
  id: number;
  nombre: string;
  activos: number;
  cerrados: number;
  total: number;
  anchoActivos: number;
  anchoCerrados: number;
}

/** Panel de indicadores del coordinador. */
@Component({
  selector: 'app-indicadores',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  templateUrl: './indicadores.html',
  styleUrl: './indicadores.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Indicadores {
  private readonly reportes = inject(ReporteService);

  protected readonly filtros = inject(NonNullableFormBuilder).group({
    desde: [null as Date | null],
    hasta: [null as Date | null],
    paisId: [null as number | null],
  });

  protected readonly paises = signal<Catalogo[]>([]);
  protected readonly datos = signal<IndicadoresDto | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly vistaEstados = signal<'grafico' | 'tabla'>('grafico');
  protected readonly vistaCarga = signal<'grafico' | 'tabla'>('grafico');

  protected readonly enCurso = computed(() => {
    const p = this.datos()?.porEstado ?? {};
    return (p.EN_PROCESO ?? 0) + (p.VALIDACION ?? 0);
  });

  protected readonly pendientes = computed(() => this.datos()?.porEstado.PENDIENTE ?? 0);

  protected readonly barrasEstado = computed<BarraEstado[]>(() => {
    const d = this.datos();
    if (!d) return [];
    const max = Math.max(...ESTADOS.map((e) => d.porEstado[e] ?? 0), 1);
    const total = d.totalRequerimientos || 1;
    return ESTADOS.map((estado) => {
      const cantidad = d.porEstado[estado] ?? 0;
      return {
        estado,
        nombre: NOMBRE_ESTADO[estado],
        cantidad,
        porcentaje: Math.round((cantidad / total) * 100),
        ancho: (cantidad / max) * ESCALA,
      };
    });
  });

  protected readonly barrasCarga = computed<BarraCarga[]>(() => {
    const d = this.datos();
    if (!d) return [];
    const max = Math.max(...d.cargaPorDesarrollador.map((c) => c.total), 1);
    return [...d.cargaPorDesarrollador]
      .sort((a, b) => b.activos - a.activos || b.total - a.total)
      .map((c) => {
        const cerrados = Math.max(c.total - c.activos, 0);
        return {
          id: c.desarrollador.id,
          nombre: c.desarrollador.nombre,
          activos: c.activos,
          cerrados,
          total: c.total,
          anchoActivos: (c.activos / max) * ESCALA,
          anchoCerrados: (cerrados / max) * ESCALA,
        };
      });
  });

  private peticion?: Subscription;

  constructor() {
    inject(CatalogoService)
      .listar('paises')
      .subscribe((p) => this.paises.set(p));
    this.filtros.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(() => this.cargar());
    this.cargar();
  }

  protected limpiar(): void {
    this.filtros.reset();
  }

  protected cargar(): void {
    const { desde, hasta, paisId } = this.filtros.getRawValue();
    // El rango se aplica cuando ambas fechas están completas (o ninguna).
    if (!!desde !== !!hasta) return;
    this.peticion?.unsubscribe();
    this.cargando.set(true);
    this.error.set(null);
    this.peticion = this.reportes
      .indicadores({ desde: aIsoFecha(desde), hasta: aIsoFecha(hasta), paisId })
      .subscribe({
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
}
