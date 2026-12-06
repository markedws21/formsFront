import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EstadoRq, NOMBRE_ESTADO } from '../../core/models/requerimiento.model';

@Component({
  selector: 'app-estado-chip',
  template: `<span class="chip estado-{{ estado() }}">{{ nombre() }}</span>`,
  styles: `
    .chip {
      display: inline-block;
      padding: 2px 10px;
      border-radius: 999px;
      font: var(--mat-sys-label-medium);
      white-space: nowrap;
      background: var(--estado-fondo);
      color: var(--estado-texto);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadoChip {
  readonly estado = input.required<EstadoRq>();
  protected readonly nombre = computed(() => NOMBRE_ESTADO[this.estado()]);
}
