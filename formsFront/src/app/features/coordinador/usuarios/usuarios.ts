import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { AuthService } from '../../../core/auth/auth.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { Rol, ROLES, Usuario } from '../../../core/models/usuario.model';
import { UsuarioService } from '../../../core/usuarios/usuario.service';
import { NOMBRE_ROL } from '../../../layout/menu';
import { confirmar } from '../../../shared/confirmar-dialog/confirmar-dialog';
import { UsuarioDialog } from './usuario-dialog';

/** Gestión de usuarios (COORDINADOR). */
@Component({
  selector: 'app-usuarios',
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTableModule,
  ],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Usuarios {
  private readonly servicio = inject(UsuarioService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly auth = inject(AuthService);

  protected readonly roles = ROLES;
  protected readonly nombreRoles = NOMBRE_ROL;
  protected readonly columnas = ['nombre', 'email', 'rol', 'fechaCreacion', 'activo', 'acciones'];

  protected readonly usuarios = signal<Usuario[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly rol = signal<Rol | null>(null);
  protected readonly busqueda = signal('');
  protected readonly actualizando = signal<number | null>(null);

  protected readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const rol = this.rol();
    return (this.usuarios() ?? [])
      .filter((u) => !rol || u.rol === rol)
      .filter((u) => !q || u.nombreCompleto.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto));
  });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.usuarios.set(null);
    this.error.set(null);
    this.servicio.listar().subscribe({
      next: (u) => this.usuarios.set(u),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected nombreRol(u: Usuario): string {
    return NOMBRE_ROL[u.rol];
  }

  protected esYo(u: Usuario): boolean {
    return u.id === this.auth.usuario()?.id;
  }

  protected abrir(usuario?: Usuario): void {
    this.dialog
      .open<UsuarioDialog, Usuario | null, Usuario>(UsuarioDialog, { data: usuario ?? null, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((guardado) => {
        if (!guardado) return;
        this.reemplazar(guardado);
        this.snackBar.open(`${guardado.nombreCompleto} guardado.`, 'Cerrar', { duration: 3000 });
      });
  }

  protected alternar(u: Usuario, activo: boolean): void {
    const ejecutar = () => {
      this.actualizando.set(u.id);
      this.servicio.cambiarEstado(u.id, activo).subscribe({
        next: (guardado) => {
          this.reemplazar(guardado);
          this.actualizando.set(null);
          this.snackBar.open(`${guardado.nombreCompleto} ${activo ? 'activado' : 'desactivado'}.`, 'Cerrar', { duration: 3000 });
        },
        error: (e) => {
          this.actualizando.set(null);
          this.revertir();
          this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 });
        },
      });
    };
    if (activo) {
      ejecutar();
      return;
    }
    confirmar(this.dialog, {
      titulo: 'Desactivar usuario',
      mensaje: `${u.nombreCompleto} ya no podrá iniciar sesión. ¿Deseas continuar?`,
      confirmar: 'Desactivar',
      peligroso: true,
    }).subscribe((ok) => (ok ? ejecutar() : this.revertir()));
  }

  /** Vuelve a pintar la tabla para que el interruptor recupere su valor real. */
  private revertir(): void {
    this.usuarios.update((l) => (l ? [...l] : l));
  }

  private reemplazar(guardado: Usuario): void {
    this.usuarios.update((lista) => {
      const actual = lista ?? [];
      return actual.some((u) => u.id === guardado.id)
        ? actual.map((u) => (u.id === guardado.id ? guardado : u))
        : [...actual, guardado];
    });
  }
}
