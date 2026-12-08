import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { Campana } from './campana';
import { MENU_POR_ROL, NOMBRE_ROL } from './menu';

const CLAVE_PLEGADO = 'luckyrq.menuPlegado';

@Component({
  selector: 'app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    Campana,
  ],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Layout {
  protected readonly auth = inject(AuthService);

  protected readonly esMovil = toSignal(
    inject(BreakpointObserver)
      .observe([Breakpoints.XSmall, Breakpoints.Small])
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly plegadoPreferido = signal(leerPlegado());
  protected readonly plegado = computed(() => !this.esMovil() && this.plegadoPreferido());

  protected readonly menu = computed(() => {
    const rol = this.auth.rol();
    return rol ? MENU_POR_ROL[rol] : [];
  });

  protected readonly nombreRol = computed(() => {
    const rol = this.auth.rol();
    return rol ? NOMBRE_ROL[rol] : '';
  });

  protected readonly iniciales = computed(() => {
    const u = this.auth.usuario();
    return u ? `${u.nombres.charAt(0)}${u.apellidos.charAt(0)}`.toUpperCase() : '';
  });

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(CLAVE_PLEGADO, String(this.plegadoPreferido()));
      } catch {
        return;
      }
    });
  }

  protected alternarMenu(sidenav: MatSidenav): void {
    if (this.esMovil()) sidenav.toggle();
    else this.plegadoPreferido.update((v) => !v);
  }

  protected alNavegar(sidenav: MatSidenav): void {
    if (this.esMovil()) sidenav.close();
  }

  protected salir(): void {
    this.auth.logout();
  }
}

function leerPlegado(): boolean {
  try {
    return localStorage.getItem(CLAVE_PLEGADO) === 'true';
  } catch {
    return false;
  }
}
