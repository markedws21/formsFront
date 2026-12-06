import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { merge } from 'rxjs';
import { mensajeDeError } from '../../../core/http/api-error.util';
import {
  EstadoRq,
  NOMBRE_ESTADO,
  NOMBRE_PRIORIDAD,
  Prioridad,
  PRIORIDADES,
  RequerimientoDetalle,
  RequerimientoResumen,
  TRANSICIONES,
} from '../../../core/models/requerimiento.model';
import { Usuario } from '../../../core/models/usuario.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { UsuarioService } from '../../../core/usuarios/usuario.service';
import { aIsoFecha, deIsoFecha } from '../../../shared/util/fecha.util';

export const MAX_OBSERVACION = 500;

function rangoFechasValido(grupo: AbstractControl): ValidationErrors | null {
  const inicio = grupo.get('fechaInicio')?.value as Date | null;
  const fin = grupo.get('fechaFin')?.value as Date | null;
  return inicio && fin && fin < inicio ? { rangoFechas: true } : null;
}

/**
 * Asigna o replanifica un RQ (COORDINADOR). Recibe el RQ y, al guardar, se cierra
 * devolviendo el detalle actualizado.
 */
@Component({
  selector: 'app-asignacion-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
  ],
  templateUrl: './asignacion-dialog.html',
  styleUrl: './asignacion-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AsignacionDialog {
  protected readonly rq = inject<RequerimientoResumen>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<AsignacionDialog, RequerimientoDetalle>);
  private readonly servicio = inject(RequerimientoService);

  protected readonly prioridades = PRIORIDADES;
  protected readonly nombrePrioridad = NOMBRE_PRIORIDAD;
  protected readonly nombreEstado = NOMBRE_ESTADO;
  protected readonly estadosSiguientes = TRANSICIONES[this.rq.estado];
  protected readonly maxObservacion = MAX_OBSERVACION;

  protected readonly desarrolladores = signal<Usuario[] | null>(null);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      responsableId: [this.rq.responsable?.id ?? (null as number | null), Validators.required],
      prioridad: [this.rq.prioridad ?? (null as Prioridad | null), Validators.required],
      diasDesarrollo: [this.rq.diasDesarrollo ?? (null as number | null), [Validators.required, Validators.min(1)]],
      fechaInicio: [deIsoFecha(this.rq.fechaInicio) ?? hoy(), Validators.required],
      fechaFin: [deIsoFecha(this.rq.fechaFin), Validators.required],
      estado: [this.estadoSugerido()],
      observacion: ['', Validators.maxLength(MAX_OBSERVACION)],
    },
    { validators: rangoFechasValido },
  );

  constructor() {
    inject(UsuarioService)
      .listar('DESARROLLADOR')
      .subscribe({
        next: (lista) =>
          this.desarrolladores.set(
            lista.filter((u) => u.activo || u.id === this.rq.responsable?.id),
          ),
        error: (e) => {
          this.desarrolladores.set([]);
          this.error.set(mensajeDeError(e));
        },
      });

    // Sugiere la fecha de fin a partir del inicio y los días, mientras el usuario no la edite.
    const { fechaInicio, diasDesarrollo, fechaFin } = this.form.controls;
    merge(fechaInicio.valueChanges, diasDesarrollo.valueChanges)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => {
        const inicio = fechaInicio.value;
        const dias = diasDesarrollo.value;
        if (fechaFin.dirty || !inicio || !dias || dias < 1) return;
        const fin = new Date(inicio);
        fin.setDate(fin.getDate() + dias - 1);
        fechaFin.setValue(fin);
      });
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.guardando.set(true);
    this.error.set(null);
    this.servicio
      .asignar(this.rq.id, {
        responsableId: v.responsableId!,
        prioridad: v.prioridad!,
        diasDesarrollo: v.diasDesarrollo!,
        fechaInicio: aIsoFecha(v.fechaInicio)!,
        fechaFin: aIsoFecha(v.fechaFin)!,
        estado: v.estado,
        observacion: v.observacion.trim() || null,
      })
      .subscribe({
        next: (detalle) => this.dialogRef.close(detalle),
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.guardando.set(false);
        },
      });
  }

  /** Al asignar por primera vez un RQ pendiente, lo más habitual es pasarlo a EN_PROCESO. */
  private estadoSugerido(): EstadoRq | null {
    return this.rq.estado === 'PENDIENTE' && !this.rq.responsable ? 'EN_PROCESO' : null;
  }
}

function hoy(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
