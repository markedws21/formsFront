/** Formato único de error que devuelve la API. */
export interface ApiError {
  fechaHora: string;
  estado: number;
  error: string;
  mensaje: string;
}
