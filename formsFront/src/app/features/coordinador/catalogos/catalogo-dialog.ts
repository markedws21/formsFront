import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CatalogoService } from '../../../core/catalogos/catalogo.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { Catalogo, TipoCatalogo } from '../../../core/models/catalogo.model';

export interface DatosCatalogoDialog {
  tipo: TipoCatalogo;
  singular: string;
  item?: Catalogo;
}

@Component({
  selector: 'app-catalogo-dialog',
  imports: [ReactiveFormsModule, MatButtonModule, MatCheckboxModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ datos.item ? 'Editar' : 'Agregar' }} {{ datos.singular }}</h2>
    <mat-dialog-content>
      <form id="form-catalogo" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
        <mat-form-field appearance="outline" class="ancho">
          <mat-label>Nombre</mat-label>
          <input matInput formControlName="nombre" maxlength="100" cdkFocusInitial />
          @if (form.controls.nombre.hasError('required') || form.controls.nombre.hasError('pattern')) {
            <mat-error>Ingresa el nombre.</mat-error>
          }
        </mat-form-field>
        <mat-checkbox formControlName="activo">Activo (disponible en el formulario de registro)</mat-checkbox>
      </form>
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close [disabled]="guardando()">Cancelar</button>
      <button mat-flat-button type="submit" form="form-catalogo" [disabled]="guardando()">Guardar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .ancho { width: 100%; min-width: 320px; margin-top: 8px; }
    .error { margin: 12px 0 0; color: var(--mat-sys-error); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogoDialog {
  protected readonly datos = inject<DatosCatalogoDialog>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<CatalogoDialog, Catalogo>);
  private readonly servicio = inject(CatalogoService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    nombre: [this.datos.item?.nombre ?? '', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    activo: [this.datos.item?.activo ?? true],
  });

  protected readonly guardando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nombre, activo } = this.form.getRawValue();
    const cuerpo = { nombre: nombre.trim(), activo };
    const { tipo, item } = this.datos;
    this.guardando.set(true);
    this.error.set(null);
    (item ? this.servicio.actualizar(tipo, item.id, cuerpo) : this.servicio.crear(tipo, cuerpo)).subscribe({
      next: (guardado) => this.dialogRef.close(guardado),
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.guardando.set(false);
      },
    });
  }
}
