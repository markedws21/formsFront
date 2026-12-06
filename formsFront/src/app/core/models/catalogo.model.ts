export type TipoCatalogo = 'paises' | 'direcciones' | 'gerentes' | 'cuentas' | 'canales';

export interface Catalogo {
  id: number;
  nombre: string;
  activo: boolean;
}

export interface CatalogoRequest {
  nombre: string;
  activo?: boolean;
}

export const CATALOGOS: { tipo: TipoCatalogo; nombre: string; singular: string }[] = [
  { tipo: 'paises', nombre: 'Países', singular: 'país' },
  { tipo: 'direcciones', nombre: 'Direcciones', singular: 'dirección' },
  { tipo: 'gerentes', nombre: 'Gerentes IC', singular: 'gerente IC' },
  { tipo: 'cuentas', nombre: 'Cuentas', singular: 'cuenta' },
  { tipo: 'canales', nombre: 'Canales', singular: 'canal' },
];
