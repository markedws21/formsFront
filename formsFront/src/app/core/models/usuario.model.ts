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
  /** Obligatoria al crear; vacía al editar = no cambia. Entre 8 y 72 caracteres. */
  password?: string | null;
  rol: Rol;
}
