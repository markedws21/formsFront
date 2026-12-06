import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { paramsDe } from '../http/params.util';
import { FiltrosIndicadores, Indicadores } from '../models/reporte.model';

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/reportes`;

  /** Solo COORDINADOR. */
  indicadores(filtros: FiltrosIndicadores = {}): Observable<Indicadores> {
    return this.http.get<Indicadores>(`${this.url}/indicadores`, { params: paramsDe(filtros) });
  }
}
