export interface Notificacion {
  id: number;
  asunto: string;
  mensaje: string;
  leida: boolean;
  fecha: string;
  requerimientoId: number | null;
  codigoRequerimiento: string | null;
}
