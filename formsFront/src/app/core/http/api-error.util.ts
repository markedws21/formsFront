import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/api-error.model';

const MENSAJES_POR_ESTADO: Record<number, string> = {
  0: 'No se pudo conectar con el servidor.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'El recurso solicitado no existe.',
  413: 'El archivo supera el tamaño máximo permitido (10 MB).',
  502: 'El servidor de la API no responde. Verifica que el backend esté levantado.',
  503: 'El servidor de la API no está disponible en este momento.',
  504: 'El servidor de la API tardó demasiado en responder.',
};

/** Obtiene el texto a mostrar al usuario a partir de un error HTTP. */
export function mensajeDeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const cuerpo = err.error as Partial<ApiError> | null;
    if (cuerpo && typeof cuerpo === 'object' && typeof cuerpo.mensaje === 'string' && cuerpo.mensaje) {
      return cuerpo.mensaje;
    }
    // Respuesta que no es el JSON de error de la API (por ejemplo, una página HTML del servidor).
    console.error('Error HTTP no esperado', err);
    return MENSAJES_POR_ESTADO[err.status] ?? `Ocurrió un error inesperado (código ${err.status}).`;
  }
  console.error('Error inesperado', err);
  return 'Ocurrió un error inesperado. Revisa la consola del navegador (F12) para más detalle.';
}
