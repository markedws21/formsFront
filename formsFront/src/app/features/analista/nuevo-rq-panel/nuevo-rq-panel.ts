import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { forkJoin, Observable } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { CatalogoService } from '../../../core/catalogos/catalogo.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { Catalogo, TipoCatalogo } from '../../../core/models/catalogo.model';
import {
  NOMBRE_TIPO,
  NuevoRequerimiento,
  Plataforma,
  PLATAFORMAS,
  RequerimientoDetalle,
  TipoRq,
  TIPOS,
} from '../../../core/models/requerimiento.model';
import { RequerimientoService } from '../../../core/requerimientos/requerimiento.service';
import { confirmar } from '../../../shared/confirmar-dialog/confirmar-dialog';
import { SelectorArchivos } from '../../../shared/selector-archivos/selector-archivos';

type Catalogos = Record<TipoCatalogo, Catalogo[]>;
type CampoCatalogo = 'paisId' | 'direccionId' | 'gerenteIcId' | 'cuentaId' | 'canalId';

const MAX_DESCRIPCION = 4000;

@Component({
  selector: 'app-nuevo-rq-panel',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    SelectorArchivos,
  ],
  templateUrl: './nuevo-rq-panel.html',
  styleUrl: './nuevo-rq-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NuevoRqPanel {
  private readonly servicio = inject(RequerimientoService);
  private readonly catalogoService = inject(CatalogoService);
  private readonly dialogRef = inject(MatDialogRef<NuevoRqPanel, RequerimientoDetalle>);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthService);

  protected readonly tipos = TIPOS;
  protected readonly plataformas = PLATAFORMAS;
  protected readonly nombreTipo = NOMBRE_TIPO;
  protected readonly maxDescripcion = MAX_DESCRIPCION;

  protected readonly campos: { control: CampoCatalogo; catalogo: TipoCatalogo; etiqueta: string }[] = [
    { control: 'paisId', catalogo: 'paises', etiqueta: 'País' },
    { control: 'direccionId', catalogo: 'direcciones', etiqueta: 'Dirección' },
    { control: 'gerenteIcId', catalogo: 'gerentes', etiqueta: 'Gerente IC' },
    { control: 'cuentaId', catalogo: 'cuentas', etiqueta: 'Cuenta' },
    { control: 'canalId', catalogo: 'canales', etiqueta: 'Canal' },
  ];

  protected readonly form = inject(NonNullableFormBuilder).group({
    tipo: ['RQ' as TipoRq, Validators.required],
    plataforma: [null as Plataforma | null, Validators.required],
    paisId: [null as number | null, Validators.required],
    direccionId: [null as number | null, Validators.required],
    gerenteIcId: [null as number | null, Validators.required],
    cuentaId: [null as number | null, Validators.required],
    canalId: [null as number | null, Validators.required],
    descripcion: ['', [Validators.required, Validators.maxLength(MAX_DESCRIPCION), Validators.pattern(/\S/)]],
    copiaCorreo: [true],
  });

  protected readonly archivos = signal<File[]>([]);
  protected readonly catalogos = signal<Catalogos | null>(null);
  protected readonly errorCarga = signal<string | null>(null);
  protected readonly enviando = signal(false);
  protected readonly errorEnvio = signal<string | null>(null);

  constructor() {
    this.cargarCatalogos();
    this.dialogRef.disableClose = true;
    this.dialogRef.backdropClick().subscribe(() => this.cerrar());
    this.dialogRef.keydownEvents().subscribe((e) => {
      if (e.key === 'Escape') this.cerrar();
    });
  }

  protected cargarCatalogos(): void {
    this.errorCarga.set(null);
    forkJoin({
      paises: this.catalogoService.listar('paises', true),
      direcciones: this.catalogoService.listar('direcciones', true),
      gerentes: this.catalogoService.listar('gerentes', true),
      cuentas: this.catalogoService.listar('cuentas', true),
      canales: this.catalogoService.listar('canales', true),
    }).subscribe({
      next: (c) => this.catalogos.set(c),
      error: (e) => this.errorCarga.set(mensajeDeError(e)),
    });
  }

  protected cerrar(): void {
    if (this.enviando()) return;
    if (!this.form.dirty && !this.archivos().length) {
      this.dialogRef.close();
      return;
    }
    this.confirmarDescarte().subscribe((ok) => ok && this.dialogRef.close());
  }

  protected registrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.errorEnvio.set(null);
    this.form.disable();

    const valor = this.form.getRawValue();
    const datos = { ...valor, descripcion: valor.descripcion.trim() } as NuevoRequerimiento;

    this.servicio.registrar(datos, this.archivos()).subscribe({
      next: (rq) => this.dialogRef.close(rq),
      error: (e) => {
        this.errorEnvio.set(mensajeDeError(e));
        this.enviando.set(false);
        this.form.enable();
      },
    });
  }

  private confirmarDescarte(): Observable<boolean | undefined> {
    return confirmar(this.dialog, {
      titulo: 'Descartar requerimiento',
      mensaje: 'Tienes datos sin guardar. ¿Deseas cerrar el formulario y descartarlos?',
      confirmar: 'Descartar',
      peligroso: true,
    });
  }
}
