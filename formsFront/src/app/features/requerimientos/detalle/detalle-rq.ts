import { DatePipe, Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/auth/auth.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import {
  Adjunto,
  Comentario,
  EstadoRq,
  NOMBRE_ESTADO,
  NOMBRE_PRIORIDAD,
  NOMBRE_TIPO,
  RequerimientoDetalle,
} from '../../../core/models/requerimiento.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { EstadoChip } from '../../../shared/estado-chip/estado-chip';
import { confirmar } from '../../../shared/confirmar-dialog/confirmar-dialog';
import { SelectorArchivos } from '../../../shared/selector-archivos/selector-archivos';
import { AsignacionDialog, MAX_OBSERVACION } from '../asignacion-dialog/asignacion-dialog';
import { formatearTamano, guardarDescarga } from '../../../shared/util/archivos.util';

@Component({
  selector: 'app-detalle-rq',
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressBarModule,
    MatSelectModule,
    EstadoChip,
    SelectorArchivos,
  ],
  templateUrl: './detalle-rq.html',
  styleUrl: './detalle-rq.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetalleRq {
  private readonly servicio = inject(RequerimientoService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly location = inject(Location);
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthService);

  /** Parámetro :id de la ruta. */
  readonly id = input.required<string>();

  protected readonly nombreTipo = NOMBRE_TIPO;
  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly nombrePrioridad = NOMBRE_PRIORIDAD;
  protected readonly formatearTamano = formatearTamano;

  protected readonly rq = signal<RequerimientoDetalle | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly maxObservacion = MAX_OBSERVACION;

  /** El coordinador puede asignar o replanificar mientras el RQ no esté cerrado. */
  protected readonly puedeAsignar = computed(() => {
    const rq = this.rq();
    return !!rq && this.auth.tieneRol('COORDINADOR') && rq.estadosSiguientes.length > 0;
  });

  /** Cambian estado el coordinador o el desarrollador responsable. */
  protected readonly puedeCambiarEstado = computed(() => {
    const rq = this.rq();
    if (!rq || rq.estadosSiguientes.length === 0) return false;
    if (this.auth.tieneRol('COORDINADOR')) return true;
    return this.auth.tieneRol('DESARROLLADOR') && rq.responsable?.id === this.auth.usuario()?.id;
  });

  protected readonly nuevoEstado = signal<EstadoRq | null>(null);
  protected readonly observacionEstado = signal('');
  protected readonly cambiandoEstado = signal(false);

  protected readonly comentarios = signal<Comentario[]>([]);
  protected readonly nuevoComentario = signal('');
  protected readonly comentando = signal(false);

  protected readonly archivosNuevos = signal<File[]>([]);
  protected readonly subiendo = signal(false);
  protected readonly descargando = signal<number | null>(null);

  constructor() {
    effect(() => this.cargar(Number(this.id())));
  }

  protected volver(): void {
    this.location.back();
  }

  protected recargar(): void {
    this.cargar(Number(this.id()));
  }

  private cargar(id: number): void {
    this.error.set(null);
    this.rq.set(null);
    this.servicio.detalle(id).subscribe({
      next: (rq) => this.rq.set(rq),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
    this.servicio.comentarios(id).subscribe({
      next: (c) => this.comentarios.set(c),
      error: () => this.comentarios.set([]),
    });
  }

  protected abrirAsignacion(): void {
    const rq = this.rq();
    if (!rq) return;
    this.dialog
      .open(AsignacionDialog, { data: rq, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((actualizado) => {
        if (!actualizado) return;
        this.rq.set(actualizado);
        this.snackBar.open(`${actualizado.codigo} asignado a ${actualizado.responsable?.nombre}.`, 'Cerrar', { duration: 4000 });
      });
  }

  protected cambiarEstado(): void {
    const rq = this.rq();
    const estado = this.nuevoEstado();
    if (!rq || !estado) return;
    const ejecutar = () => {
      this.cambiandoEstado.set(true);
      this.servicio
        .cambiarEstado(rq.id, { estado, observacion: this.observacionEstado().trim() || null })
        .subscribe({
          next: (actualizado) => {
            this.rq.set(actualizado);
            this.nuevoEstado.set(null);
            this.observacionEstado.set('');
            this.cambiandoEstado.set(false);
            this.snackBar.open(`Estado cambiado a ${this.nombreEstado[estado]}.`, 'Cerrar', { duration: 4000 });
          },
          error: (e) => {
            this.cambiandoEstado.set(false);
            this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 6000 });
          },
        });
    };
    if (estado === 'CANCELADO' || estado === 'TERMINADO') {
      confirmar(this.dialog, {
        titulo: estado === 'CANCELADO' ? 'Cancelar requerimiento' : 'Terminar requerimiento',
        mensaje: `${rq.codigo} pasará a ${this.nombreEstado[estado]} y ya no podrá modificarse. ¿Deseas continuar?`,
        confirmar: estado === 'CANCELADO' ? 'Cancelar RQ' : 'Terminar RQ',
        peligroso: estado === 'CANCELADO',
      }).subscribe((ok) => ok && ejecutar());
    } else {
      ejecutar();
    }
  }

  protected descargar(adjunto: Adjunto): void {
    this.descargando.set(adjunto.id);
    this.servicio.descargarAdjunto(adjunto.urlDescarga).subscribe({
      next: (resp) => {
        guardarDescarga(resp, adjunto.nombreArchivo);
        this.descargando.set(null);
      },
      error: (e) => {
        this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 });
        this.descargando.set(null);
      },
    });
  }

  protected subirAdjuntos(): void {
    const rq = this.rq();
    if (!rq || !this.archivosNuevos().length) return;
    this.subiendo.set(true);
    this.servicio.subirAdjuntos(rq.id, this.archivosNuevos()).subscribe({
      next: () => {
        this.archivosNuevos.set([]);
        this.subiendo.set(false);
        this.snackBar.open('Archivos adjuntados.', 'Cerrar', { duration: 3000 });
        this.servicio.detalle(rq.id).subscribe((d) => this.rq.set(d));
      },
      error: (e) => {
        this.subiendo.set(false);
        this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 });
      },
    });
  }

  protected comentar(): void {
    const rq = this.rq();
    const contenido = this.nuevoComentario().trim();
    if (!rq || !contenido) return;
    this.comentando.set(true);
    this.servicio.comentar(rq.id, contenido).subscribe({
      next: (c) => {
        this.comentarios.update((lista) => [...lista, c]);
        this.nuevoComentario.set('');
        this.comentando.set(false);
      },
      error: (e) => {
        this.comentando.set(false);
        this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 });
      },
    });
  }
}
