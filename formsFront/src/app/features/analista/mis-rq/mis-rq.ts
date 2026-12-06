import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { mensajeDeError } from '../../../core/http/api-error.util';
import {
  ESTADOS_ACTIVOS,
  EstadoRq,
  MisRequerimientos,
  NOMBRE_TIPO,
  TipoRq,
  TIPOS,
} from '../../../core/models/requerimiento.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { ResumenEstados } from '../../../shared/resumen-estados/resumen-estados';
import { TablaRq } from '../../../shared/tabla-rq/tabla-rq';

/** RQ del analista que siguen en curso (pendientes, en proceso o en validación). */
@Component({
  selector: 'app-mis-rq',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    ResumenEstados,
    TablaRq,
  ],
  templateUrl: './mis-rq.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisRq {
  private readonly servicio = inject(RequerimientoService);

  protected readonly estados = ESTADOS_ACTIVOS;
  protected readonly tipos = TIPOS;
  protected readonly nombreTipo = NOMBRE_TIPO;

  protected readonly datos = signal<MisRequerimientos | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly estado = signal<EstadoRq | null>(null);
  protected readonly tipo = signal<TipoRq | null>(null);

  protected readonly filtrados = computed(() => {
    const estado = this.estado();
    const tipo = this.tipo();
    return (this.datos()?.requerimientos ?? []).filter(
      (rq) =>
        ESTADOS_ACTIVOS.includes(rq.estado) &&
        (!estado || rq.estado === estado) &&
        (!tipo || rq.tipo === tipo),
    );
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.error.set(null);
    this.datos.set(null);
    this.servicio.misRq().subscribe({
      next: (d) => this.datos.set(d),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected alternarEstado(estado: EstadoRq): void {
    this.estado.update((actual) => (actual === estado ? null : estado));
  }
}
