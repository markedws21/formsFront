import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EstadoRq, NOMBRE_ESTADO } from '../../core/models/requerimiento.model';

@Component({
  selector: 'app-resumen-estados',
  template: `
    <div class="tarjetas">
      @if (total() !== null) {
        <button
          type="button"
          class="tarjeta todos"
          [class.activa]="seleccionado() === null"
          [attr.aria-pressed]="seleccionado() === null"
          (click)="todos.emit()"
        >
          <span class="cantidad">{{ total() }}</span>
          <span class="nombre">Todos</span>
        </button>
      }
      @for (estado of estados(); track estado) {
        <button
          type="button"
          class="tarjeta estado-{{ estado }}"
          [class.activa]="seleccionado() === estado"
          [attr.aria-pressed]="seleccionado() === estado"
          (click)="elegir.emit(estado)"
        >
          <span class="cantidad">{{ resumen()?.[estado] ?? 0 }}</span>
          <span class="nombre">{{ nombres[estado] }}</span>
        </button>
      }
      @if (sinAsignar() !== null) {
        <button
          type="button"
          class="tarjeta sin-asignar"
          [class.activa]="seleccionado() === 'SIN_ASIGNAR'"
          [attr.aria-pressed]="seleccionado() === 'SIN_ASIGNAR'"
          (click)="elegirSinAsignar.emit()"
        >
          <span class="cantidad">{{ sinAsignar() }}</span>
          <span class="nombre">Sin asignar</span>
        </button>
      }
    </div>
  `,
  styles: `
    .tarjetas {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .tarjeta {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      padding: 14px 16px;
      border: 2px solid transparent;
      border-radius: 12px;
      background: var(--estado-fondo);
      color: var(--estado-texto);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .tarjeta:hover, .tarjeta:focus-visible, .tarjeta.activa { border-color: currentColor; outline: none; }
    .sin-asignar { --estado-fondo: var(--mat-sys-error-container); --estado-texto: var(--mat-sys-on-error-container); }
    .todos { --estado-fondo: var(--mat-sys-surface-container-high); --estado-texto: var(--mat-sys-on-surface); }
    .cantidad { font: var(--mat-sys-headline-medium); }
    .nombre { font: var(--mat-sys-label-large); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenEstados {
  readonly resumen = input<Partial<Record<EstadoRq, number>> | null>(null);
  readonly estados = input.required<EstadoRq[]>();
  readonly seleccionado = input<EstadoRq | 'SIN_ASIGNAR' | null>(null);
  readonly total = input<number | null>(null);
  readonly sinAsignar = input<number | null>(null);
  readonly elegir = output<EstadoRq>();
  readonly todos = output<void>();
  readonly elegirSinAsignar = output<void>();

  protected readonly nombres = NOMBRE_ESTADO;
}
