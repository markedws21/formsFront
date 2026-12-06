import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { ESTADOS, EstadoRq, MisRequerimientos } from '../../../core/models/requerimiento.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { ResumenEstados } from '../../../shared/resumen-estados/resumen-estados';
import { TablaRq } from '../../../shared/tabla-rq/tabla-rq';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressBarModule, ResumenEstados, TablaRq],
  templateUrl: './inicio.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Inicio {
  private readonly servicio = inject(RequerimientoService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly estados = ESTADOS;
  protected readonly datos = signal<MisRequerimientos | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly recientes = computed(() =>
    [...(this.datos()?.requerimientos ?? [])]
      .sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro))
      .slice(0, 5),
  );

  constructor() {
    this.servicio.misRq().subscribe({
      next: (d) => this.datos.set(d),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected verEstado(estado: EstadoRq): void {
    this.router.navigate(['/historico'], { queryParams: { estado } });
  }
}
