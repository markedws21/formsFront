import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Catalogo, CatalogoRequest, TipoCatalogo } from '../models/catalogo.model';

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/catalogos`;

  listar(tipo: TipoCatalogo, soloActivos = false): Observable<Catalogo[]> {
    return this.http.get<Catalogo[]>(`${this.url}/${tipo}`, { params: { soloActivos } });
  }

  /** Solo COORDINADOR. */
  crear(tipo: TipoCatalogo, datos: CatalogoRequest): Observable<Catalogo> {
    return this.http.post<Catalogo>(`${this.url}/${tipo}`, datos);
  }

  /** Solo COORDINADOR. Desactivar = activo: false. */
  actualizar(tipo: TipoCatalogo, id: number, datos: CatalogoRequest): Observable<Catalogo> {
    return this.http.put<Catalogo>(`${this.url}/${tipo}/${id}`, datos);
  }
}
