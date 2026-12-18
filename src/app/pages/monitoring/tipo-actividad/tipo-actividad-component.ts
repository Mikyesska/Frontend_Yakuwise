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
import { GetTiposActividadParams, TipoActividadData, TiposActividadListResponse } from '../../../shared/interfaces/actividades-interface';
import { TiposActividadService } from '../../../shared/services/tipos-actividad.service';
import { AlertService } from '../../../shared/services/alert.service';
import { ActivityTypeModalComponent } from '../modals/activity-type/activity-type-modal-component';

@Component({
  selector: 'app-tipo-actividad-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './tipo-actividad-component.html',
  styleUrl: './tipo-actividad-component.scss',
})

export class TipoActividadComponent {
  private readonly dialog = inject(MatDialog);
  private readonly tiposActividadService = inject(TiposActividadService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_tipo_actividad';
  private loadSubscription?: Subscription;

  readonly tiposActividad = signal<TipoActividadData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalTiposActividad = signal<number>(0);

  readonly displayedColumns: string[] = ['id_tipo_actividad', 'nombre_tipo_actividad', 'descripcion', 'estado', 'accion'];

  constructor() {
    this.loadTiposActividad();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadTiposActividad();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadTiposActividad();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadTiposActividad();
  }

  openActivityTypeModal(tipoActividad?: TipoActividadData): void {
    const dialogRef = this.dialog.open(ActivityTypeModalComponent, {
      data: tipoActividad,
      disableClose: true,
      panelClass: 'custom-responsive-modal-activity-type'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadTiposActividad();
      }
    });
  }

  private loadTiposActividad(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.tiposActividadService.getTiposActividad(this.buildQueryParams()).subscribe({
      next: (response: TiposActividadListResponse) => {
        this.tiposActividad.set(response.results);
        this.totalTiposActividad.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar tipos de actividad. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetTiposActividadParams {
    const params: GetTiposActividadParams = {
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
  // Cualquier otro texto se busca por nombre del tipo de actividad.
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
