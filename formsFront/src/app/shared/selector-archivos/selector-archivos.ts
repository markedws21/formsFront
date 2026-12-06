import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { ACCEPT_ARCHIVOS, formatearTamano, validarArchivo } from '../util/archivos.util';

/** Zona para elegir o arrastrar archivos; valida formato y tamaño antes de aceptarlos. */
@Component({
  selector: 'app-selector-archivos',
  imports: [MatButtonModule, MatIconModule, MatListModule],
  templateUrl: './selector-archivos.html',
  styleUrl: './selector-archivos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorArchivos {
  readonly archivos = model<File[]>([]);
  readonly deshabilitado = input(false);

  protected readonly accept = ACCEPT_ARCHIVOS;
  protected readonly formatearTamano = formatearTamano;
  protected readonly errores = signal<string[]>([]);
  protected readonly arrastrando = signal(false);

  protected alSeleccionar(input: HTMLInputElement): void {
    this.agregar(Array.from(input.files ?? []));
    input.value = '';
  }

  protected alSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastrando.set(false);
    if (this.deshabilitado()) return;
    this.agregar(Array.from(evento.dataTransfer?.files ?? []));
  }

  protected alArrastrar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastrando.set(true);
  }

  protected quitar(indice: number): void {
    this.archivos.update((lista) => lista.filter((_, i) => i !== indice));
  }

  private agregar(nuevos: File[]): void {
    const errores: string[] = [];
    const validos: File[] = [];
    for (const archivo of nuevos) {
      const error = validarArchivo(archivo);
      if (error) errores.push(error);
      else validos.push(archivo);
    }
    this.errores.set(errores);
    if (validos.length) {
      this.archivos.update((lista) => [
        ...lista,
        ...validos.filter((v) => !lista.some((a) => a.name === v.name && a.size === v.size)),
      ]);
    }
  }
}
