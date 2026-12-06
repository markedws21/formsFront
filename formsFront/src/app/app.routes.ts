import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard, invitadoGuard, rolGuard } from './core/auth/auth.guards';
import { AuthService } from './core/auth/auth.service';
import { INICIO_POR_ROL } from './layout/menu';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [invitadoGuard],
    title: 'Ingresar · LuckyRQ',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () => {
          const rol = inject(AuthService).rol();
          return rol ? INICIO_POR_ROL[rol] : '/login';
        },
      },

      // ANALISTA
      {
        path: '',
        canMatch: [rolGuard('ANALISTA')],
        children: [
          {
            path: 'inicio',
            title: 'Inicio · LuckyRQ',
            loadComponent: () => import('./features/analista/inicio/inicio').then((m) => m.Inicio),
          },
          {
            path: 'requerimientos/nuevo',
            title: 'Nuevo RQ · LuckyRQ',
            loadComponent: () => import('./features/analista/nuevo-rq/nuevo-rq').then((m) => m.NuevoRq),
          },
          {
            path: 'mis-rq',
            title: 'Mis RQ · LuckyRQ',
            loadComponent: () => import('./features/analista/mis-rq/mis-rq').then((m) => m.MisRq),
          },
          {
            path: 'historico',
            title: 'Histórico · LuckyRQ',
            loadComponent: () => import('./features/analista/historico/historico').then((m) => m.Historico),
          },
        ],
      },

      // COORDINADOR
      {
        path: '',
        canMatch: [rolGuard('COORDINADOR')],
        children: [
          {
            path: 'indicadores',
            title: 'Indicadores · LuckyRQ',
            loadComponent: () => import('./features/coordinador/indicadores/indicadores').then((m) => m.Indicadores),
          },
          {
            path: 'asignaciones',
            title: 'Asignaciones · LuckyRQ',
            loadComponent: () =>
              import('./features/coordinador/asignaciones/asignaciones').then((m) => m.Asignaciones),
          },
          {
            path: 'catalogos',
            title: 'Catálogos · LuckyRQ',
            loadComponent: () => import('./features/coordinador/catalogos/catalogos').then((m) => m.Catalogos),
          },
          {
            path: 'usuarios',
            title: 'Usuarios · LuckyRQ',
            loadComponent: () => import('./features/coordinador/usuarios/usuarios').then((m) => m.Usuarios),
          },
        ],
      },

      // COORDINADOR y DESARROLLADOR
      {
        path: 'bandeja',
        canMatch: [rolGuard('COORDINADOR', 'DESARROLLADOR')],
        title: 'Bandeja de RQ · LuckyRQ',
        loadComponent: () => import('./features/bandeja/bandeja').then((m) => m.Bandeja),
      },

      // Todos los roles
      {
        path: 'requerimientos/:id',
        title: 'Detalle de RQ · LuckyRQ',
        loadComponent: () => import('./features/requerimientos/detalle/detalle-rq').then((m) => m.DetalleRq),
      },
      {
        path: 'notificaciones',
        title: 'Notificaciones · LuckyRQ',
        loadComponent: () => import('./features/notificaciones/notificaciones').then((m) => m.Notificaciones),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
