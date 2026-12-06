import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EstadoRq, NOMBRE_ESTADO } from '../../core/models/requerimiento.model';

/** Tarjetas con la cantidad de RQ por estado. Emite el estado al hacer clic. */
@Component({
  selector: 'app-resumen-estados',
  template: `
    <div class="tarjetas">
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
    </div>
  `,
  styles: `
    .tarjetas {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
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
    .tarjeta:hover, .tarjeta:focus-visible { border-color: currentColor; outline: none; }
    .tarjeta.activa { border-color: currentColor; }
    .cantidad { font: var(--mat-sys-headline-medium); }
    .nombre { font: var(--mat-sys-label-large); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenEstados {
  readonly resumen = input<Partial<Record<EstadoRq, number>> | null>(null);
  readonly estados = input.required<EstadoRq[]>();
  readonly seleccionado = input<EstadoRq | null>(null);
  readonly elegir = output<EstadoRq>();

  protected readonly nombres = NOMBRE_ESTADO;
}
