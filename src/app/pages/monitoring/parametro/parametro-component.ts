import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { ButtonComponent } from '../../../shared/components/button/button-component/button-component';
import { GetParametrosParams, ParametroData, ParametrosListResponse } from '../../../shared/interfaces/parametros-interface';
import { ParametrosService } from '../../../shared/services/parametros.service';
import { AlertService } from '../../../shared/services/alert.service';
import { ParameterModalComponent } from '../modals/parameter/parameter-modal-component';

@Component({
  selector: 'app-parametro-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './parametro-component.html',
  styleUrl: './parametro-component.scss',
})

export class ParametroComponent {
  private readonly dialog = inject(MatDialog);
  private readonly parametrosService = inject(ParametrosService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_parametro';
  private loadSubscription?: Subscription;

  readonly parametros = signal<ParametroData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalParametros = signal<number>(0);

  readonly displayedColumns: string[] = ['id_parametro', 'nombre_parametro', 'abreviatura', 'abreviatura_unidad_medida', 'nombre_tipo_parametro', 'estado', 'accion'];

  constructor() {
    this.loadParametros();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadParametros();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadParametros();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadParametros();
  }

  openParameterModal(parametro?: ParametroData): void {
    const dialogRef = this.dialog.open(ParameterModalComponent, {
      data: parametro,
      disableClose: true,
      panelClass: 'custom-responsive-modal-parameter'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadParametros();
      }
    });
  }

  private loadParametros(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.parametrosService.getParametros(this.buildQueryParams()).subscribe({
      next: (response: ParametrosListResponse) => {
        this.parametros.set(response.results);
        this.totalParametros.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar parámetros. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetParametrosParams {
    const params: GetParametrosParams = {
      ordering: this.buildOrdering(),
      page: this.pageIndex(),
      page_size: this.pageSize()
    };

    const term = this.searchTerm().trim();
    const estado = this.resolveEstadoFilter(term.toLowerCase());

    if (estado !== null) {
      params.estado = estado;
    } else if (term) {
      params.search = term;
    }

    return params;
  }

  // "act", "activ", "activo" filtran activos; "inac", "inactivo" filtran inactivos.
  // Cualquier otro texto se busca por nombre, abreviatura, unidad de medida o tipo de parámetro.
  private resolveEstadoFilter(term: string): boolean | null {
    if (term.length >= 3 && 'inactivo'.startsWith(term)) return false;
    if (term.length >= 3 && 'activo'.startsWith(term)) return true;
    return null;
  }

  private buildOrdering(): string {
    const sort = this.activeSort();
    if (!sort.active || !sort.direction) {
      return this.DEFAULT_ORDERING;
    }

    const direction = sort.direction === 'asc' ? '' : '-';
    return `${direction}${sort.active}`;
  }
}
