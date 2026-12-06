import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { paramsDe } from '../http/params.util';
import {
  AsignacionRequest,
  CambioEstadoRequest,
  Comentario,
  FiltrosBandeja,
  FiltrosMisRq,
  MisRequerimientos,
  NuevoRequerimiento,
  Pagina,
  PaginaSolicitada,
  RequerimientoDetalle,
  RequerimientoResumen,
} from '../models/requerimiento.model';

@Injectable({ providedIn: 'root' })
export class RequerimientoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/requerimientos`;

  /** Registra un RQ o incidencia con sus adjuntos (multipart/form-data). */
  registrar(datos: NuevoRequerimiento, archivos: File[]): Observable<RequerimientoDetalle> {
    const form = new FormData();
    for (const [clave, valor] of Object.entries(datos)) form.append(clave, String(valor));
    for (const archivo of archivos) form.append('archivos', archivo, archivo.name);
    return this.http.post<RequerimientoDetalle>(this.url, form);
  }

  misRq(filtros: FiltrosMisRq = {}): Observable<MisRequerimientos> {
    return this.http.get<MisRequerimientos>(`${this.url}/mis-rq`, { params: paramsDe(filtros) });
  }

  exportarMisRq(filtros: FiltrosMisRq = {}): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.url}/mis-rq/exportar`, {
      params: paramsDe(filtros),
      responseType: 'blob',
      observe: 'response',
    });
  }

  /** Bandeja paginada (COORDINADOR y DESARROLLADOR). */
  bandeja(filtros: FiltrosBandeja, pagina: PaginaSolicitada): Observable<Pagina<RequerimientoResumen>> {
    return this.http.get<Pagina<RequerimientoResumen>>(this.url, {
      params: paramsDe({ ...filtros, ...pagina }),
    });
  }

  detalle(id: number): Observable<RequerimientoDetalle> {
    return this.http.get<RequerimientoDetalle>(`${this.url}/${id}`);
  }

  asignar(id: number, datos: AsignacionRequest): Observable<RequerimientoDetalle> {
    return this.http.put<RequerimientoDetalle>(`${this.url}/${id}/asignacion`, datos);
  }

  cambiarEstado(id: number, datos: CambioEstadoRequest): Observable<RequerimientoDetalle> {
    return this.http.patch<RequerimientoDetalle>(`${this.url}/${id}/estado`, datos);
  }

  subirAdjuntos(id: number, archivos: File[]): Observable<unknown> {
    const form = new FormData();
    for (const archivo of archivos) form.append('archivos', archivo, archivo.name);
    return this.http.post(`${this.url}/${id}/adjuntos`, form);
  }

  /** Descarga un adjunto; urlDescarga es relativa al servidor (p. ej. /api/requerimientos/1/adjuntos/1). */
  descargarAdjunto(urlDescarga: string): Observable<HttpResponse<Blob>> {
    const url = urlDescarga.startsWith('http') ? urlDescarga : `${environment.serverUrl}${urlDescarga}`;
    return this.http.get(url, { responseType: 'blob', observe: 'response' });
  }

  comentarios(id: number): Observable<Comentario[]> {
    return this.http.get<Comentario[]>(`${this.url}/${id}/comentarios`);
  }

  comentar(id: number, contenido: string): Observable<Comentario> {
    return this.http.post<Comentario>(`${this.url}/${id}/comentarios`, { contenido });
  }
}
