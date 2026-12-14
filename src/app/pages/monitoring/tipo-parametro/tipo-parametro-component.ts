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
import { GetTiposParametroParams, TipoParametroData, TiposParametroListResponse } from '../../../shared/interfaces/tipos-parametro-interface';
import { TiposParametroService } from '../../../shared/services/tipos-parametro.service';
import { AlertService } from '../../../shared/services/alert.service';
import { ParameterTypeModalComponent } from '../modals/parameter-type/parameter-type-modal-component';

@Component({
  selector: 'app-tipo-parametro-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './tipo-parametro-component.html',
  styleUrl: './tipo-parametro-component.scss',
})

export class TipoParametroComponent {
  private readonly dialog = inject(MatDialog);
  private readonly tiposParametroService = inject(TiposParametroService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_tipo_parametro';
  private loadSubscription?: Subscription;

  readonly tiposParametro = signal<TipoParametroData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalTiposParametro = signal<number>(0);

  readonly displayedColumns: string[] = ['id_tipo_parametro', 'nombre_tipo_parametro', 'estado', 'accion'];

  constructor() {
    this.loadTiposParametro();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadTiposParametro();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadTiposParametro();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadTiposParametro();
  }

  openParameterTypeModal(tipoParametro?: TipoParametroData): void {
    const dialogRef = this.dialog.open(ParameterTypeModalComponent, {
      data: tipoParametro,
      disableClose: true,
      panelClass: 'custom-responsive-modal-parameter-type'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTiposParametro();
      }
    });
  }

  private loadTiposParametro(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.tiposParametroService.getTiposParametro(this.buildQueryParams()).subscribe({
      next: (response: TiposParametroListResponse) => {
        this.tiposParametro.set(response.results);
        this.totalTiposParametro.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar tipos de parámetro. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetTiposParametroParams {
    const params: GetTiposParametroParams = {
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
  // Cualquier otro texto se busca por nombre del tipo de parámetro.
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
