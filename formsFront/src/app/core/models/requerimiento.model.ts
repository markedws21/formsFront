export type TipoRq = 'RQ' | 'INCIDENCIA';
export type Plataforma = 'WEB' | 'APP' | 'ERP';
export type Prioridad = 'ALTA' | 'MEDIA' | 'BAJA';
export type EstadoRq = 'PENDIENTE' | 'EN_PROCESO' | 'VALIDACION' | 'TERMINADO' | 'CANCELADO';

export const TIPOS: TipoRq[] = ['RQ', 'INCIDENCIA'];
export const PLATAFORMAS: Plataforma[] = ['WEB', 'APP', 'ERP'];
export const PRIORIDADES: Prioridad[] = ['ALTA', 'MEDIA', 'BAJA'];
export const ESTADOS: EstadoRq[] = ['PENDIENTE', 'EN_PROCESO', 'VALIDACION', 'TERMINADO', 'CANCELADO'];
export const ESTADOS_ACTIVOS: EstadoRq[] = ['PENDIENTE', 'EN_PROCESO', 'VALIDACION'];

export const NOMBRE_TIPO: Record<TipoRq, string> = { RQ: 'Requerimiento', INCIDENCIA: 'Incidencia' };
export const NOMBRE_PRIORIDAD: Record<Prioridad, string> = { ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' };
export const NOMBRE_ESTADO: Record<EstadoRq, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  VALIDACION: 'Validación',
  TERMINADO: 'Terminado',
  CANCELADO: 'Cancelado',
};

export interface Referencia {
  id: number;
  nombre: string;
}

export interface RequerimientoResumen {
  id: number;
  codigo: string;
  tipo: TipoRq;
  plataforma: Plataforma;
  descripcion: string;
  pais: Referencia | null;
  cuenta: Referencia | null;
  canal: Referencia | null;
  solicitante: Referencia | null;
  responsable: Referencia | null;
  estado: EstadoRq;
  prioridad: Prioridad | null;
  diasDesarrollo: number | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  fechaRegistro: string;
  /** Solo en PENDIENTE. */
  posicionCola: number | null;
  totalCola: number | null;
}

export interface Adjunto {
  id: number;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  urlDescarga: string;
}

export interface HistorialEstado {
  id: number;
  estadoAnterior: EstadoRq | null;
  estadoNuevo: EstadoRq;
  usuario: Referencia | null;
  observacion: string | null;
  fechaCambio: string;
}

export interface RequerimientoDetalle extends RequerimientoResumen {
  direccion: Referencia | null;
  gerenteIc: Referencia | null;
  emailSolicitante: string | null;
  estadosSiguientes: EstadoRq[];
  copiaCorreo: boolean;
  fechaActualizacion: string | null;
  adjuntos: Adjunto[];
  historial: HistorialEstado[];
}

export interface Comentario {
  id: number;
  autor: Referencia;
  rolAutor: string;
  contenido: string;
  fecha: string;
}

export interface NuevoRequerimiento {
  tipo: TipoRq;
  plataforma: Plataforma;
  descripcion: string;
  paisId: number;
  direccionId: number;
  gerenteIcId: number;
  cuentaId: number;
  canalId: number;
  copiaCorreo: boolean;
}

export interface FiltrosMisRq {
  estado?: EstadoRq | null;
  tipo?: TipoRq | null;
  /** yyyy-MM-dd */
  desde?: string | null;
  hasta?: string | null;
}

export interface MisRequerimientos {
  resumen: Record<EstadoRq, number>;
  requerimientos: RequerimientoResumen[];
}

export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

/** Transiciones permitidas por la API (las mismas que devuelve estadosSiguientes en el detalle). */
export const TRANSICIONES: Record<EstadoRq, EstadoRq[]> = {
  PENDIENTE: ['EN_PROCESO', 'CANCELADO'],
  EN_PROCESO: ['VALIDACION', 'CANCELADO'],
  VALIDACION: ['TERMINADO', 'EN_PROCESO', 'CANCELADO'],
  TERMINADO: [],
  CANCELADO: [],
};

export function esEstadoFinal(estado: EstadoRq): boolean {
  return TRANSICIONES[estado].length === 0;
}

export interface FiltrosBandeja {
  estado?: EstadoRq | null;
  tipo?: TipoRq | null;
  plataforma?: Plataforma | null;
  paisId?: number | null;
  responsableId?: number | null;
  codigo?: string | null;
  /** yyyy-MM-dd */
  desde?: string | null;
  hasta?: string | null;
}

export interface PaginaSolicitada {
  page: number;
  size: number;
  /** Por ejemplo "fechaRegistro,desc". */
  sort?: string;
}

export interface AsignacionRequest {
  responsableId: number;
  prioridad: Prioridad;
  diasDesarrollo: number;
  /** yyyy-MM-dd */
  fechaInicio: string;
  fechaFin: string;
  /** Si se omite, el RQ conserva su estado. */
  estado?: EstadoRq | null;
  observacion?: string | null;
}

export interface CambioEstadoRequest {
  estado: EstadoRq;
  observacion?: string | null;
}
