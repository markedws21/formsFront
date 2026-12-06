import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { CatalogoService } from '../../../core/catalogos/catalogo.service';
import { mensajeDeError } from '../../../core/http/api-error.util';
import { Catalogo, CATALOGOS } from '../../../core/models/catalogo.model';
import { CatalogoDialog, DatosCatalogoDialog } from './catalogo-dialog';

/** Mantenimiento de los catálogos del formulario de registro (COORDINADOR). */
@Component({
  selector: 'app-catalogos',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatTableModule,
    MatTabsModule,
  ],
  templateUrl: './catalogos.html',
  styleUrl: './catalogos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Catalogos {
  private readonly servicio = inject(CatalogoService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly catalogos = CATALOGOS;
  protected readonly columnas = ['nombre', 'activo', 'acciones'];

  protected readonly indice = signal(0);
  protected readonly actual = computed(() => CATALOGOS[this.indice()]);
  protected readonly items = signal<Catalogo[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly actualizando = signal<number | null>(null);

  protected readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const lista = [...(this.items() ?? [])].sort((a, b) => a.nombre.localeCompare(b.nombre));
    return q ? lista.filter((i) => i.nombre.toLowerCase().includes(q)) : lista;
  });

  constructor() {
    this.cargar();
  }

  protected cambiarPestana(indice: number): void {
    this.indice.set(indice);
    this.busqueda.set('');
    this.cargar();
  }

  protected cargar(): void {
    this.items.set(null);
    this.error.set(null);
    this.servicio.listar(this.actual().tipo).subscribe({
      next: (lista) => this.items.set(lista),
      error: (e) => this.error.set(mensajeDeError(e)),
    });
  }

  protected abrir(item?: Catalogo): void {
    const { tipo, singular } = this.actual();
    this.dialog
      .open<CatalogoDialog, DatosCatalogoDialog, Catalogo>(CatalogoDialog, { data: { tipo, singular, item } })
      .afterClosed()
      .subscribe((guardado) => {
        if (!guardado) return;
        this.reemplazar(guardado);
        this.snackBar.open(`"${guardado.nombre}" guardado.`, 'Cerrar', { duration: 3000 });
      });
  }

  protected alternar(item: Catalogo, activo: boolean): void {
    this.actualizando.set(item.id);
    this.servicio.actualizar(this.actual().tipo, item.id, { nombre: item.nombre, activo }).subscribe({
      next: (guardado) => {
        this.reemplazar(guardado);
        this.actualizando.set(null);
        this.snackBar.open(`"${guardado.nombre}" ${activo ? 'activado' : 'desactivado'}.`, 'Cerrar', { duration: 3000 });
      },
      error: (e) => {
        this.actualizando.set(null);
        // Fuerza a la plantilla a volver al valor anterior del interruptor.
        this.items.update((l) => (l ? [...l] : l));
        this.snackBar.open(mensajeDeError(e), 'Cerrar', { duration: 5000 });
      },
    });
  }

  private reemplazar(guardado: Catalogo): void {
    this.items.update((lista) => {
      const actual = lista ?? [];
      return actual.some((i) => i.id === guardado.id)
        ? actual.map((i) => (i.id === guardado.id ? guardado : i))
        : [...actual, guardado];
    });
  }
}
