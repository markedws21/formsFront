import { Rol } from '../core/models/usuario.model';

export interface OpcionMenu {
  etiqueta: string;
  icono: string;
  ruta: string;
}

export const MENU_POR_ROL: Record<Rol, OpcionMenu[]> = {
  ANALISTA: [
    { etiqueta: 'Inicio', icono: 'home', ruta: '/inicio' },
    { etiqueta: 'Histórico', icono: 'history', ruta: '/historico' },
    { etiqueta: 'Notificaciones', icono: 'notifications', ruta: '/notificaciones' },
  ],
  COORDINADOR: [
    { etiqueta: 'Indicadores', icono: 'insights', ruta: '/indicadores' },
    { etiqueta: 'Bandeja de RQ', icono: 'inbox', ruta: '/bandeja' },
    { etiqueta: 'Asignaciones', icono: 'assignment_ind', ruta: '/asignaciones' },
    { etiqueta: 'Catálogos', icono: 'list_alt', ruta: '/catalogos' },
    { etiqueta: 'Usuarios', icono: 'group', ruta: '/usuarios' },
  ],
  DESARROLLADOR: [{ etiqueta: 'Bandeja de RQ', icono: 'inbox', ruta: '/bandeja' }],
};

export const INICIO_POR_ROL: Record<Rol, string> = {
  ANALISTA: '/inicio',
  COORDINADOR: '/indicadores',
  DESARROLLADOR: '/bandeja',
};

export const NOMBRE_ROL: Record<Rol, string> = {
  ANALISTA: 'Analista',
  COORDINADOR: 'Coordinador',
  DESARROLLADOR: 'Desarrollador',
};
