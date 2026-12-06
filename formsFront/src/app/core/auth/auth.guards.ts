import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { Rol } from '../models/usuario.model';
import { AuthService } from './auth.service';

/** Exige sesión iniciada; si no, manda al login recordando la URL. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.token) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Impide entrar al login si ya hay sesión. */
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.token ? inject(Router).createUrlTree(['/']) : true;
};

/**
 * Restringe un grupo de rutas a ciertos roles (usar en canMatch).
 *
 * Devuelve false (no redirige) para que el router siga probando las demás rutas: varios
 * grupos comparten path '' y una redirección aquí provocaría un bucle infinito para los
 * roles que no son el del primer grupo. Si ninguna ruta coincide, el comodín '**' lleva
 * al inicio del rol.
 */
export function rolGuard(...roles: Rol[]): CanMatchFn {
  return () => inject(AuthService).tieneRol(...roles);
}
