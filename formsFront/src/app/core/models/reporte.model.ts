import { EstadoRq, Referencia } from './requerimiento.model';

export interface CargaDesarrollador {
  desarrollador: Referencia;
  activos: number;
  total: number;
}

export interface Indicadores {
  totalRequerimientos: number;
  porEstado: Partial<Record<EstadoRq, number>>;
  tiempoPromedioAtencionDias: number | null;
  cargaPorDesarrollador: CargaDesarrollador[];
}

export interface FiltrosIndicadores {
  /** yyyy-MM-dd */
  desde?: string | null;
  hasta?: string | null;
  paisId?: number | null;
}
