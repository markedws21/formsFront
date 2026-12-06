/** Convierte una fecha local a yyyy-MM-dd (formato que espera la API). */
export function aIsoFecha(fecha: Date | null | undefined): string | null {
  if (!fecha) return null;
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Convierte yyyy-MM-dd a fecha local (sin desfase por zona horaria). */
export function deIsoFecha(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
}
