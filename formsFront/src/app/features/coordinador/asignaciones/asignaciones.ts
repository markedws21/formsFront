import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { CargaDesarrollador } from '../../../core/models/reporte.model';
import {
  EstadoRq,
  NOMBRE_ESTADO,
  NOMBRE_PRIORIDAD,
  NOMBRE_TIPO,
  RequerimientoDetalle,
  RequerimientoResumen,
} from '../../../core/models/requerimiento.model';
import { ReporteService } from '../../../core/reportes/reporte.service';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { UsuarioService } from '../../../core/usuarios/usuario.service';
import { EstadoChip } from '../../../shared/estado-chip/estado-chip';
import { AsignacionDialog } from '../../requerimientos/asignacion-dialog/asignacion-dialog';

type Vista = 'PENDIENTE' | 'EN_PROCESO' | 'VALIDACION';

/** Cola de RQ para asignar o replanificar, junto con la carga de cada desarrollador. */
@Component({
  selector: 'app-asignaciones',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    EstadoChip,
  ],
  templateUrl: './asignaciones.html',
  styleUrl: './asignaciones.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Asignaciones {
  private readonly servicio = inject(RequerimientoService);
  private readonly reportes = inject(ReporteService);
  private readonly usuarios = inject(UsuarioService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly vistas: Vista[] = ['PENDIENTE', 'EN_PROCESO', 'VALIDACION'];
  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly columnas = ['cola', 'codigo', 'tipo', 'descripcion', 'estado', 'prioridad', 'responsable', 'fechas', 'acciones'];

  protected readonly vista = signal<Vista>('PENDIENTE');
  protected readonly requerimientos = signal<RequerimientoResumen[] | null>(null);
  protected readonly total = signal(0);
  protected readonly carga = signal<CargaDesarrollador[] | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.cargar();
    this.cargarCarga();
  }

  protected cambiarVista(v: Vista): void {
    this.vista.set(v);
    this.cargar();
  }

  protected cargar(): void {
    this.requerimientos.set(null);
    this.error.set(null);
    const estado: EstadoRq = this.vista();
    // La cola se atiende por orden de llegada: los más antiguos primero.
    this.servicio.bandeja({ estado }, { page: 0, size: 100, sort: 'fechaRegistro,asc' }).subscribe({
      next: (p) => {
        this.requerimientos.set(p.contenido);
        this.total.set(p.totalElementos);
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  /**
   * La API solo informa la carga de quienes tienen RQ asignados; se completa con los
   * desarrolladores activos sin asignaciones para que aparezcan con 0.
   */
  private cargarCarga(): void {
    forkJoin({
      indicadores: this.reportes.indicadores(),
      desarrolladores: this.usuarios.listar('DESARROLLADOR').pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ indicadores, desarrolladores }) => {
        const carga = [...indicadores.cargaPorDesarrollador];
        for (const d of desarrolladores) {
          if (d.activo && !carga.some((c) => c.desarrollador.id === d.id)) {
            carga.push({ desarrollador: { id: d.id, nombre: d.nombreCompleto }, activos: 0, total: 0 });
          }
        }
        this.carga.set(carga.sort((a, b) => a.activos - b.activos || a.desarrollador.nombre.localeCompare(b.desarrollador.nombre)));
      },
      error: () => this.carga.set([]),
    });
  }

  protected asignar(rq: RequerimientoResumen): void {
    this.dialog
      .open<AsignacionDialog, RequerimientoResumen, RequerimientoDetalle>(AsignacionDialog, {
        data: rq,
        width: '560px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((actualizado) => {
        if (!actualizado) return;
        this.snackBar.open(`${actualizado.codigo} asignado a ${actualizado.responsable?.nombre}.`, 'Cerrar', {
          duration: 4000,
        });
        this.cargar();
        this.cargarCarga();
      });
  }

  protected tipoDe(rq: RequerimientoResumen): string {
    return NOMBRE_TIPO[rq.tipo];
  }

  protected prioridadDe(rq: RequerimientoResumen): string {
    return rq.prioridad ? NOMBRE_PRIORIDAD[rq.prioridad] : '—';
  }

  protected porcentaje(c: CargaDesarrollador): number {
    const max = Math.max(...(this.carga() ?? []).map((x) => x.activos), 1);
    return Math.round((c.activos / max) * 100);
  }
}
