import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UpperCasePipe } from '@angular/common';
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
import { GetPlantasParams, PlantaData, PlantasListResponse } from '../../../shared/interfaces/plantas-interface';
import { PlantasService } from '../../../shared/services/plantas.service';
import { AlertService } from '../../../shared/services/alert.service';
import { PlantModalComponent } from '../modals/plant/plant-modal-component';

@Component({
  selector: 'app-planta-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule, UpperCasePipe],
  templateUrl: './planta-component.html',
  styleUrl: './planta-component.scss',
})

export class PlantaComponent {
  private readonly dialog = inject(MatDialog);
  private readonly plantasService = inject(PlantasService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_planta';
  private loadSubscription?: Subscription;

  readonly plantas = signal<PlantaData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalPlantas = signal<number>(0);

  readonly displayedColumns: string[] = ['id_planta', 'nombre_planta', 'abreviatura_planta', 'nombre_tipo_planta', 'nombre_proyecto', 'estado', 'accion'];

  constructor() {
    this.loadPlantas();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadPlantas();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadPlantas();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadPlantas();
  }

  openPlantModal(planta?: PlantaData): void {
    const dialogRef = this.dialog.open(PlantModalComponent, {
      data: planta,
      disableClose: true,
      panelClass: 'custom-responsive-modal-plant'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadPlantas();
      }
    });
  }

  private loadPlantas(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.plantasService.getPlantas(this.buildQueryParams()).subscribe({
      next: (response: PlantasListResponse) => {
        this.plantas.set(response.results);
        this.totalPlantas.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar plantas. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetPlantasParams {
    const params: GetPlantasParams = {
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
  // Cualquier otro texto se busca por nombre, abreviatura, tipo de planta o proyecto.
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
