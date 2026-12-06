import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { Rol, ROLES, Usuario } from '../../../core/models/usuario.model';
import { UsuarioService } from '../../../core/usuarios/usuario.service';
import { NOMBRE_ROL } from '../../../layout/menu';

@Component({
  selector: 'app-usuario-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './usuario-dialog.html',
  styles: `
    .cuadricula { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; padding-top: 8px; }
    .completo { grid-column: 1 / -1; }
    .error { margin: 0; color: var(--mat-sys-error); }
    @media (max-width: 599px) { .cuadricula { grid-template-columns: 1fr; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsuarioDialog {
  /** Usuario a editar, o null para crear uno nuevo. */
  protected readonly usuario = inject<Usuario | null>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<UsuarioDialog, Usuario>);
  private readonly servicio = inject(UsuarioService);

  protected readonly roles = ROLES;
  protected readonly nombreRol = NOMBRE_ROL;
  protected readonly esNuevo = !this.usuario;

  protected readonly form = inject(NonNullableFormBuilder).group({
    nombres: [this.usuario?.nombres ?? '', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    apellidos: [this.usuario?.apellidos ?? '', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    email: [this.usuario?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: [
      '',
      this.esNuevo
        ? [Validators.required, Validators.minLength(8), Validators.maxLength(72)]
        : [Validators.minLength(8), Validators.maxLength(72)],
    ],
    rol: [this.usuario?.rol ?? (null as Rol | null), Validators.required],
  });

  protected readonly verPassword = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const datos = {
      nombres: v.nombres.trim(),
      apellidos: v.apellidos.trim(),
      email: v.email.trim(),
      password: v.password || null,
      rol: v.rol!,
    };
    this.guardando.set(true);
    this.error.set(null);
    (this.usuario ? this.servicio.actualizar(this.usuario.id, datos) : this.servicio.crear(datos)).subscribe({
      next: (u) => this.dialogRef.close(u),
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.guardando.set(false);
      },
    });
  }
}
