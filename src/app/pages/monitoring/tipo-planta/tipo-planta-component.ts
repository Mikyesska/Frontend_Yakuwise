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
import { GetTiposPlantaParams, TipoPlantaData, TiposPlantaListResponse } from '../../../shared/interfaces/tipos-planta-interface';
import { TiposPlantaService } from '../../../shared/services/tipos-planta.service';
import { AlertService } from '../../../shared/services/alert.service';
import { PlantTypeModalComponent } from '../modals/plant-type/plant-type-modal-component';

@Component({
  selector: 'app-tipo-planta-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './tipo-planta-component.html',
  styleUrl: './tipo-planta-component.scss',
})

export class TipoPlantaComponent {
  private readonly dialog = inject(MatDialog);
  private readonly tiposPlantaService = inject(TiposPlantaService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_tipo_planta';
  private loadSubscription?: Subscription;

  readonly tiposPlanta = signal<TipoPlantaData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalTiposPlanta = signal<number>(0);

  readonly displayedColumns: string[] = ['id_tipo_planta', 'nombre_tipo_planta', 'estado', 'accion'];

  constructor() {
    this.loadTiposPlanta();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadTiposPlanta();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadTiposPlanta();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadTiposPlanta();
  }

  openPlantTypeModal(tipoPlanta?: TipoPlantaData): void {
    const dialogRef = this.dialog.open(PlantTypeModalComponent, {
      data: tipoPlanta,
      disableClose: true,
      panelClass: 'custom-responsive-modal-plant-type'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTiposPlanta();
      }
    });
  }

  private loadTiposPlanta(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.tiposPlantaService.getTiposPlanta(this.buildQueryParams()).subscribe({
      next: (response: TiposPlantaListResponse) => {
        this.tiposPlanta.set(response.results);
        this.totalTiposPlanta.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar tipos de planta. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetTiposPlantaParams {
    const params: GetTiposPlantaParams = {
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
  // Cualquier otro texto se busca por nombre del tipo de planta.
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
