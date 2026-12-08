import { Injectable, signal } from '@angular/core';
import { EstadoRq, Plataforma, TipoRq } from '../../core/models/requerimiento.model';

export interface EstadoBandeja {
  codigo: string;
  estado: EstadoRq | null;
  tipo: TipoRq | null;
  plataforma: Plataforma | null;
  paisId: number | null;
  responsableId: number | null;
  sinAsignar: boolean;
  desde: Date | null;
  hasta: Date | null;
  soloMios: boolean;
  page: number;
  size: number;
  sortActivo: string;
  sortDireccion: 'asc' | 'desc';
}

export const ESTADO_BANDEJA_INICIAL: EstadoBandeja = {
  codigo: '',
  estado: null,
  tipo: null,
  plataforma: null,
  paisId: null,
  responsableId: null,
  sinAsignar: false,
  desde: null,
  hasta: null,
  soloMios: true,
  page: 0,
  size: 10,
  sortActivo: 'fechaRegistro',
  sortDireccion: 'desc',
};

@Injectable({ providedIn: 'root' })
export class BandejaFiltrosStore {
  readonly estado = signal<EstadoBandeja>(ESTADO_BANDEJA_INICIAL);
}
