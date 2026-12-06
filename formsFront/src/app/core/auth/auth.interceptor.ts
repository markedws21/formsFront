import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

const URL_LOGIN = `${environment.apiUrl}/auth/login`;

/**
 * Agrega el token Bearer a las peticiones hacia la API y, si la API responde 401
 * (token vencido o inválido), cierra la sesión y redirige al login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const esApi = req.url.startsWith(environment.apiUrl);
  const esLogin = req.url === URL_LOGIN;
  const token = esApi && !esLogin ? auth.token : null;

  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(peticion).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && esApi && !esLogin) {
        auth.logout(router.url);
      }
      return throwError(() => err);
    }),
  );
};
