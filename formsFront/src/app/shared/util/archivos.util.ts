import { HttpResponse } from '@angular/common/http';

export const EXTENSIONES_PERMITIDAS = ['pdf', 'xlsx', 'docx', 'png', 'jpg', 'jpeg'];
export const ACCEPT_ARCHIVOS = EXTENSIONES_PERMITIDAS.map((e) => `.${e}`).join(',');
export const TAMANO_MAXIMO_BYTES = 10 * 1024 * 1024;

/** Devuelve el motivo por el que un archivo no se puede adjuntar, o null si es válido. */
export function validarArchivo(archivo: File): string | null {
  const ext = archivo.name.split('.').pop()?.toLowerCase() ?? '';
  if (!EXTENSIONES_PERMITIDAS.includes(ext)) {
    return `${archivo.name}: formato no permitido (solo PDF, XLSX, DOCX, PNG o JPG).`;
  }
  if (archivo.size > TAMANO_MAXIMO_BYTES) {
    return `${archivo.name}: supera el tamaño máximo de 10 MB.`;
  }
  return null;
}

export function formatearTamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Guarda en disco una respuesta binaria, usando el nombre de Content-Disposition si viene. */
export function guardarDescarga(resp: HttpResponse<Blob>, nombrePorDefecto: string): void {
  if (!resp.body) return;
  const nombre = nombreDesdeCabecera(resp.headers.get('Content-Disposition')) ?? nombrePorDefecto;
  const url = URL.createObjectURL(resp.body);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function nombreDesdeCabecera(cabecera: string | null): string | null {
  if (!cabecera) return null;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(cabecera);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1].trim());
    } catch {
      /* sigue con filename= */
    }
  }
  const simple = /filename="?([^";]+)"?/i.exec(cabecera);
  return simple ? simple[1].trim() : null;
}
