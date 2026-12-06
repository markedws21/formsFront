import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, interval, startWith, switchMap } from 'rxjs';
import { Notificacion } from '../core/models/notificacion.model';
import { NotificacionService } from '../core/notificaciones/notificacion.service';

const INTERVALO_REFRESCO_MS = 60_000;

@Component({
  selector: 'app-campana',
  imports: [DatePipe, RouterLink, MatBadgeModule, MatButtonModule, MatDividerModule, MatIconModule, MatMenuModule],
  templateUrl: './campana.html',
  styleUrl: './campana.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Campana implements OnInit {
  protected readonly servicio = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pendientes = signal<Notificacion[]>([]);
  protected readonly cargando = signal(false);

  ngOnInit(): void {
    interval(INTERVALO_REFRESCO_MS)
      .pipe(
        startWith(0),
        switchMap(() => this.servicio.refrescarContador().pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  protected alAbrir(): void {
    this.cargando.set(true);
    this.servicio.listar(true).subscribe({
      next: (lista) => {
        this.pendientes.set(lista.slice(0, 8));
        this.servicio.noLeidas.set(lista.length);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  protected abrir(n: Notificacion): void {
    this.servicio.marcarLeida(n.id).subscribe();
    if (n.requerimientoId) this.router.navigate(['/requerimientos', n.requerimientoId]);
  }

  protected marcarTodas(): void {
    this.servicio.marcarTodasLeidas().subscribe(() => this.pendientes.set([]));
  }
}
