import { HttpParams } from '@angular/common/http';

/** Construye HttpParams omitiendo valores vacíos (null, undefined o ''). */
export function paramsDe(obj: object): HttpParams {
  let params = new HttpParams();
  for (const [clave, valor] of Object.entries(obj)) {
    if (valor !== null && valor !== undefined && valor !== '') {
      params = params.set(clave, String(valor));
    }
  }
  return params;
}
