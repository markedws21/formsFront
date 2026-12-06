import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notificacion } from '../models/notificacion.model';

@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/notificaciones`;

  /** Cantidad de notificaciones no leídas (badge de la campana). */
  readonly noLeidas = signal(0);

  listar(soloNoLeidas = false): Observable<Notificacion[]> {
    return this.http.get<Notificacion[]>(this.url, { params: { soloNoLeidas } });
  }

  refrescarContador(): Observable<{ noLeidas: number }> {
    return this.http
      .get<{ noLeidas: number }>(`${this.url}/no-leidas/contador`)
      .pipe(tap(({ noLeidas }) => this.noLeidas.set(noLeidas)));
  }

  marcarLeida(id: number): Observable<unknown> {
    return this.http
      .patch(`${this.url}/${id}/leida`, null)
      .pipe(tap(() => this.noLeidas.update((n) => Math.max(n - 1, 0))));
  }

  marcarTodasLeidas(): Observable<unknown> {
    return this.http.patch(`${this.url}/leidas`, null).pipe(tap(() => this.noLeidas.set(0)));
  }
}
