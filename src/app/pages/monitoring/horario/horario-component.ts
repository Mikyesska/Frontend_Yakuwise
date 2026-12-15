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
import { GetHorariosParams, HorarioData, HorariosListResponse } from '../../../shared/interfaces/horarios-interface';
import { HorariosService } from '../../../shared/services/horarios.service';
import { AlertService } from '../../../shared/services/alert.service';
import { ScheduleModalComponent } from '../modals/schedule/schedule-modal-component';

@Component({
  selector: 'app-horario-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule],
  templateUrl: './horario-component.html',
  styleUrl: './horario-component.scss',
})

export class HorarioComponent {
  private readonly dialog = inject(MatDialog);
  private readonly horariosService = inject(HorariosService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_horario';
  private loadSubscription?: Subscription;

  readonly horarios = signal<HorarioData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalHorarios = signal<number>(0);

  readonly displayedColumns: string[] = ['id_horario', 'nombre_horario', 'abreviatura_horario', 'hora', 'estado', 'accion'];

  constructor() {
    this.loadHorarios();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadHorarios();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadHorarios();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadHorarios();
  }

  openScheduleModal(horario?: HorarioData): void {
    const dialogRef = this.dialog.open(ScheduleModalComponent, {
      data: horario,
      disableClose: true,
      panelClass: 'custom-responsive-modal-schedule'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadHorarios();
      }
    });
  }

  private loadHorarios(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.horariosService.getHorarios(this.buildQueryParams()).subscribe({
      next: (response: HorariosListResponse) => {
        this.horarios.set(response.results);
        this.totalHorarios.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar horarios. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetHorariosParams {
    const params: GetHorariosParams = {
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
  // Cualquier otro texto se busca por nombre, abreviatura o descripción.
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
