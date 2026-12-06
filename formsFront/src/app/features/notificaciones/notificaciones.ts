import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { mensajeDeError } from '../../core/http/api-error.util';
import { Notificacion } from '../../core/models/notificacion.model';
import { NotificacionService } from '../../core/notificaciones/notificacion.service';

/** Bandeja de notificaciones del usuario (todos los roles). */
@Component({
  selector: 'app-notificaciones',
  imports: [DatePipe, MatButtonModule, MatButtonToggleModule, MatIconModule, MatProgressBarModule],
  templateUrl: './notificaciones.html',
  styleUrl: './notificaciones.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Notificaciones {
  private readonly servicio = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly todas = signal<Notificacion[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly soloNoLeidas = signal(false);

  protected readonly visibles = computed(() => {
    const lista = [...(this.todas() ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
    return this.soloNoLeidas() ? lista.filter((n) => !n.leida) : lista;
  });
  protected readonly hayNoLeidas = computed(() => (this.todas() ?? []).some((n) => !n.leida));

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.error.set(null);
    this.servicio.listar(false).subscribe({
      next: (lista) => {
        this.todas.set(lista);
        this.servicio.noLeidas.set(lista.filter((n) => !n.leida).length);
      },
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected abrir(n: Notificacion): void {
    if (!n.leida) this.marcar(n);
    if (n.requerimientoId) this.router.navigate(['/requerimientos', n.requerimientoId]);
  }

  protected marcar(n: Notificacion): void {
    this.servicio.marcarLeida(n.id).subscribe({
      next: () => this.todas.update((l) => l?.map((x) => (x.id === n.id ? { ...x, leida: true } : x)) ?? l),
      error: (e) => this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 }),
    });
  }

  protected marcarTodas(): void {
    this.servicio.marcarTodasLeidas().subscribe({
      next: () => this.todas.update((l) => l?.map((x) => ({ ...x, leida: true })) ?? l),
      error: (e) => this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 }),
    });
  }
}
