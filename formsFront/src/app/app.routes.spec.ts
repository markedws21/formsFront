import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { Rol, Usuario } from './core/models/usuario.model';

/** AuthService falso con sesión iniciada para el rol indicado. */
function authFalso(rol: Rol) {
  const usuario = signal<Usuario>({
    id: 1,
    nombres: 'Prueba',
    apellidos: rol,
    nombreCompleto: `Prueba ${rol}`,
    email: 'prueba@luckyrq.test',
    rol,
    activo: true,
    fechaCreacion: '2026-01-01T00:00:00',
  });
  return {
    token: 'token-falso',
    usuario,
    rol: computed(() => usuario().rol),
    autenticado: computed(() => true),
    tieneRol: (...roles: Rol[]) => roles.includes(rol),
    logout: () => undefined,
  };
}

async function navegarComo(rol: Rol, url: string): Promise<string> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNativeDateAdapter(),
      { provide: AuthService, useValue: authFalso(rol) },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return TestBed.inject(Router).url;
}

describe('Rutas por rol', () => {
  const casos: { rol: Rol; url: string; esperado: string }[] = [
    // Inicio de cada rol al entrar a la raíz.
    { rol: 'ANALISTA', url: '/', esperado: '/inicio' },
    { rol: 'COORDINADOR', url: '/', esperado: '/indicadores' },
    { rol: 'DESARROLLADOR', url: '/', esperado: '/bandeja' },
    // Pantallas propias de cada rol (antes, Coordinador y Desarrollador entraban en bucle).
    { rol: 'COORDINADOR', url: '/indicadores', esperado: '/indicadores' },
    { rol: 'COORDINADOR', url: '/usuarios', esperado: '/usuarios' },
    { rol: 'COORDINADOR', url: '/bandeja', esperado: '/bandeja' },
    { rol: 'DESARROLLADOR', url: '/bandeja', esperado: '/bandeja' },
    { rol: 'ANALISTA', url: '/mis-rq', esperado: '/mis-rq' },
    // Pantallas de otro rol: vuelven al inicio del propio.
    { rol: 'ANALISTA', url: '/usuarios', esperado: '/inicio' },
    { rol: 'DESARROLLADOR', url: '/indicadores', esperado: '/bandeja' },
    { rol: 'COORDINADOR', url: '/mis-rq', esperado: '/indicadores' },
    // Compartidas.
    { rol: 'DESARROLLADOR', url: '/requerimientos/1', esperado: '/requerimientos/1' },
    { rol: 'COORDINADOR', url: '/notificaciones', esperado: '/notificaciones' },
  ];

  for (const { rol, url, esperado } of casos) {
    it(`${rol} en ${url} termina en ${esperado}`, async () => {
      expect(await navegarComo(rol, url)).toBe(esperado);
    });
  }
});
