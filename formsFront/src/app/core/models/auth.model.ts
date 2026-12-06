import { Usuario } from './usuario.model';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tipo: 'Bearer';
  /** Fecha ISO en UTC. */
  expiraEn: string;
  usuario: Usuario;
}
