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
import { GetUnidadesMedidaParams, UnidadMedidaData, UnidadesMedidaListResponse } from '../../../shared/interfaces/unidades-medida-interface';
import { UnidadesMedidaService } from '../../../shared/services/unidades-medida.service';
import { AlertService } from '../../../shared/services/alert.service';
import { UnitModalComponent } from '../modals/unit/unit-modal-component';

@Component({
  selector: 'app-unidad-medida-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './unidad-medida-component.html',
  styleUrl: './unidad-medida-component.scss',
})

export class UnidadMedidaComponent {
  private readonly dialog = inject(MatDialog);
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_unidad_medida';
  private loadSubscription?: Subscription;

  readonly unidadesMedida = signal<UnidadMedidaData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalUnidadesMedida = signal<number>(0);

  readonly displayedColumns: string[] = ['id_unidad_medida', 'nombre_unidad_medida', 'abreviatura', 'estado', 'accion'];

  constructor() {
    this.loadUnidadesMedida();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadUnidadesMedida();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadUnidadesMedida();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadUnidadesMedida();
  }

  openUnitModal(unidadMedida?: UnidadMedidaData): void {
    const dialogRef = this.dialog.open(UnitModalComponent, {
      data: unidadMedida,
      disableClose: true,
      panelClass: 'custom-responsive-modal-unit'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadUnidadesMedida();
      }
    });
  }

  private loadUnidadesMedida(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.unidadesMedidaService.getUnidadesMedida(this.buildQueryParams()).subscribe({
      next: (response: UnidadesMedidaListResponse) => {
        this.unidadesMedida.set(response.results);
        this.totalUnidadesMedida.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar unidades de medida. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetUnidadesMedidaParams {
    const params: GetUnidadesMedidaParams = {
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
  // Cualquier otro texto se busca por nombre o abreviatura de la unidad de medida.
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
