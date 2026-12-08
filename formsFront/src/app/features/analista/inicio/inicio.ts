import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/auth/auth.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import {
  ESTADOS,
  EstadoRq,
  MisRequerimientos,
  NOMBRE_TIPO,
  RequerimientoDetalle,
  TipoRq,
  TIPOS,
} from '../../../core/models/requerimiento.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { ResumenEstados } from '../../../shared/resumen-estados/resumen-estados';
import { TablaRq } from '../../../shared/tabla-rq/tabla-rq';
import { NuevoRqPanel } from '../nuevo-rq-panel/nuevo-rq-panel';

@Component({
  selector: 'app-inicio',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    ResumenEstados,
    TablaRq,
  ],
  templateUrl: './inicio.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {
  private readonly servicio = inject(RequerimientoService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly estados = ESTADOS;
  protected readonly tipos = TIPOS;
  protected readonly nombreTipo = NOMBRE_TIPO;

  protected readonly datos = signal<MisRequerimientos | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly estado = signal<EstadoRq | null>(null);
  protected readonly tipo = signal<TipoRq | null>(null);
  protected readonly resaltadoId = signal<number | null>(null);

  protected readonly filtrados = computed(() => {
    const estado = this.estado();
    const tipo = this.tipo();
    return (this.datos()?.requerimientos ?? []).filter(
      (rq) => (!estado || rq.estado === estado) && (!tipo || rq.tipo === tipo),
    );
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio.misRq().subscribe({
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

  protected alternarEstado(estado: EstadoRq): void {
    this.estado.update((actual) => (actual === estado ? null : estado));
  }

  protected nuevoRq(): void {
    this.dialog
      .open<NuevoRqPanel, void, RequerimientoDetalle>(NuevoRqPanel, {
        panelClass: 'panel-lateral',
        position: { right: '0', top: '0' },
        width: '640px',
        maxWidth: '100vw',
        height: '100vh',
        maxHeight: '100vh',
        autoFocus: 'first-tabbable',
      })
      .afterClosed()
      .subscribe((rq) => {
        if (!rq) return;
        this.estado.set(null);
        this.tipo.set(null);
        this.resaltadoId.set(rq.id);
        this.cargar();
        this.snackBar.open(`${rq.codigo} registrado correctamente.`, 'Cerrar', { duration: 5000 });
      });
  }
}
