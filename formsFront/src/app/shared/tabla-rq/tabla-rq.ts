import { DatePipe } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { Router } from '@angular/router';
import { NOMBRE_TIPO, RequerimientoResumen } from '../../core/models/requerimiento.model';
import { EstadoChip } from '../estado-chip/estado-chip';

/** Tabla de RQ con orden y paginación en el cliente. Al hacer clic en una fila abre el detalle. */
@Component({
  selector: 'app-tabla-rq',
  imports: [DatePipe, MatTableModule, MatSortModule, MatPaginatorModule, EstadoChip],
  templateUrl: './tabla-rq.html',
  styleUrl: './tabla-rq.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablaRq implements AfterViewInit {
  private readonly router = inject(Router);

  readonly requerimientos = input.required<RequerimientoResumen[]>();
  readonly mostrarCola = input(false);
  readonly paginar = input(true);
  readonly mensajeVacio = input('No hay requerimientos para mostrar.');

  private readonly sort = viewChild(MatSort);
  private readonly paginator = viewChild(MatPaginator);

  protected nombreDeTipo(rq: RequerimientoResumen): string {
    return NOMBRE_TIPO[rq.tipo];
  }

  protected readonly datos = new MatTableDataSource<RequerimientoResumen>([]);

  protected readonly columnas = computed(() => [
    'codigo',
    'tipo',
    'plataforma',
    'descripcion',
    'estado',
    ...(this.mostrarCola() ? ['cola'] : []),
    'responsable',
    'fechaRegistro',
  ]);

  constructor() {
    this.datos.sortingDataAccessor = (rq, columna) => {
      switch (columna) {
        case 'responsable':
          return rq.responsable?.nombre ?? '';
        case 'cola':
          return rq.posicionCola ?? Number.MAX_SAFE_INTEGER;
        case 'fechaRegistro':
          return new Date(rq.fechaRegistro).getTime();
        default:
          return String(rq[columna as keyof RequerimientoResumen] ?? '');
      }
    };
    effect(() => {
      this.datos.data = this.requerimientos();
    });
  }

  ngAfterViewInit(): void {
    this.datos.sort = this.sort() ?? null;
    this.datos.paginator = this.paginar() ? (this.paginator() ?? null) : null;
  }

  protected abrir(rq: RequerimientoResumen): void {
    this.router.navigate(['/requerimientos', rq.id]);
  }
}
