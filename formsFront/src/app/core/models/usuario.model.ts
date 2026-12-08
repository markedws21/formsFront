export type Rol = 'ANALISTA' | 'COORDINADOR' | 'DESARROLLADOR';

export interface Usuario {
  id: number;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  email: string;
  rol: Rol;
  activo: boolean;
  fechaCreacion: string;
}

export const ROLES: Rol[] = ['ANALISTA', 'COORDINADOR', 'DESARROLLADOR'];

export interface UsuarioRequest {
  nombres: string;
  apellidos: string;
  email: string;
  password?: string | null;
  rol: Rol;
}
