import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse } from '../models/auth.model';
import { Rol, Usuario } from '../models/usuario.model';

interface Sesion {
  token: string;
  expiraEn: string;
  usuario: Usuario;
}

const CLAVE_SESION = 'luckyrq.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly sesion = signal<Sesion | null>(this.leerSesion());
  private temporizadorExpiracion?: ReturnType<typeof setTimeout>;

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly rol = computed<Rol | null>(() => this.usuario()?.rol ?? null);
  readonly autenticado = computed(() => this.sesion() !== null);

  constructor() {
    this.programarExpiracion();
  }

  get token(): string | null {
    const s = this.sesion();
    if (!s) return null;
    if (this.vencida(s)) {
      this.limpiar();
      return null;
    }
    return s.token;
  }

  login(credenciales: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.url}/login`, credenciales).pipe(
      tap(({ token, expiraEn, usuario }) => this.guardar({ token, expiraEn, usuario })),
    );
  }

  /** Refresca los datos del usuario actual desde la API. */
  cargarUsuarioActual(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.url}/me`).pipe(
      tap((usuario) => {
        const s = this.sesion();
        if (s) this.guardar({ ...s, usuario });
      }),
    );
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  /** Cierra la sesión y lleva al login, opcionalmente recordando a dónde volver. */
  logout(returnUrl?: string): void {
    this.limpiar();
    const queryParams = returnUrl && returnUrl !== '/login' ? { returnUrl } : undefined;
    this.router.navigate(['/login'], { queryParams });
  }

  private guardar(s: Sesion): void {
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(s));
    } catch (e) {
      // Almacenamiento lleno o bloqueado: la sesión sigue en memoria, pero se perderá al recargar.
      console.warn('No se pudo guardar la sesión en localStorage', e);
    }
    this.sesion.set(s);
    this.programarExpiracion();
  }

  private limpiar(): void {
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch {
      /* sin acceso al almacenamiento */
    }
    clearTimeout(this.temporizadorExpiracion);
    this.sesion.set(null);
  }

  private leerSesion(): Sesion | null {
    try {
      const crudo = localStorage.getItem(CLAVE_SESION);
      if (!crudo) return null;
      const s = JSON.parse(crudo) as Sesion;
      if (!s?.token || this.vencida(s)) {
        localStorage.removeItem(CLAVE_SESION);
        return null;
      }
      return s;
    } catch {
      try {
        localStorage.removeItem(CLAVE_SESION);
      } catch {
        /* sin acceso al almacenamiento */
      }
      return null;
    }
  }

  private vencida(s: Sesion): boolean {
    return new Date(s.expiraEn).getTime() <= Date.now();
  }

  /** Cierra la sesión automáticamente cuando el token expira (HU01 CA3). */
  private programarExpiracion(): void {
    clearTimeout(this.temporizadorExpiracion);
    const s = this.sesion();
    if (!s) return;
    const restante = new Date(s.expiraEn).getTime() - Date.now();
    // setTimeout admite como máximo ~24,8 días; el token dura 8 h.
    this.temporizadorExpiracion = setTimeout(
      () => this.logout(this.router.url),
      Math.min(Math.max(restante, 0), 2_147_483_647),
    );
  }
}
