import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Observable } from 'rxjs';

export interface DatosConfirmacion {
  titulo: string;
  mensaje: string;
  confirmar?: string;
  peligroso?: boolean;
}

@Component({
  selector: 'app-confirmar-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>{{ datos.titulo }}</h2>
    <mat-dialog-content>{{ datos.mensaje }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">Cancelar</button>
      <button mat-flat-button [class.peligro]="datos.peligroso" [mat-dialog-close]="true" cdkFocusInitial>
        {{ datos.confirmar ?? 'Aceptar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .peligro {
      --mat-button-filled-container-color: var(--mat-sys-error);
      --mat-button-filled-label-text-color: var(--mat-sys-on-error);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmarDialog {
  protected readonly datos = inject<DatosConfirmacion>(MAT_DIALOG_DATA);
}

/** Abre un diálogo de confirmación; emite true si el usuario acepta. */
export function confirmar(dialog: MatDialog, datos: DatosConfirmacion): Observable<boolean | undefined> {
  return dialog.open<ConfirmarDialog, DatosConfirmacion, boolean>(ConfirmarDialog, { data: datos, width: '420px' }).afterClosed();
}
