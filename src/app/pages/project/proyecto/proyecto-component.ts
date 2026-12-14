import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, UpperCasePipe } from '@angular/common';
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
import { GetProyectosParams, ProyectoData, ProyectoResponse, ProyectosListResponse } from '../../../shared/interfaces/proyectos-interface';
import { ProyectosService } from '../../../shared/services/proyectos.service';
import { ClienteService } from '../../../shared/services/cliente.service';
import { AlertService } from '../../../shared/services/alert.service';
import { ProjectModalComponent } from '../modals/project/project-modal-component';

@Component({
  selector: 'app-proyecto-component',
  imports: [RouterLink, MatButtonModule, ButtonComponent, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule, UpperCasePipe, DatePipe],
  templateUrl: './proyecto-component.html',
  styleUrl: './proyecto-component.scss',
})

export class ProyectoComponent {
  private readonly dialog = inject(MatDialog);
  private readonly proyectosService = inject(ProyectosService);
  private readonly clienteService = inject(ClienteService);
  private readonly alertService = inject(AlertService);
  private readonly DEFAULT_PAGE_SIZE = 5;
  private readonly DEFAULT_ORDERING = 'id_proyecto';
  private loadSubscription?: Subscription;

  readonly proyectos = signal<ProyectoData[]>([]);
  readonly activeSort = signal<Sort>({ active: '', direction: '' });
  readonly pageSize = signal<number>(this.DEFAULT_PAGE_SIZE);
  readonly searchTerm = signal<string>('');
  readonly pageIndex = signal<number>(1);
  readonly totalProjects = signal<number>(0);
  private readonly clientesMap = signal<Map<number, string>>(new Map());

  readonly displayedColumns: string[] = ['id_proyecto', 'nombre_proyecto', 'nombre_cliente', 'fecha_creacion', 'estado', 'accion'];

  constructor() {
    this.loadClientes();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.pageIndex.set(1);
    this.loadProjects();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.pageIndex.set(1);
    this.loadProjects();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadProjects();
  }

  openProjectModal(project?: ProyectoData): void {
    const dialogRef = this.dialog.open(ProjectModalComponent, {
      data: project,
      disableClose: true,
      panelClass: 'custom-responsive-modal-project'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadProjects();
      }
    });
  }

  private loadClientes(): void {
    this.clienteService.getCustomers({ page_size: 100 }).subscribe({
      next: (response) => {
        const map = new Map<number, string>();
        response.results.forEach(cliente => {
          if (cliente.id_cliente !== undefined) {
            map.set(cliente.id_cliente, cliente.nombre_cliente);
          }
        });
        this.clientesMap.set(map);
        this.loadProjects();
      },
      error: (error) => {
        console.error('Error al cargar clientes:', error);
        this.loadProjects();
      }
    });
  }

  private loadProjects(): void {
    // Cancela la petición anterior para que una respuesta lenta no pise a la más reciente
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.proyectosService.getProyectos(this.buildQueryParams()).subscribe({
      next: (response: ProyectosListResponse) => {
        this.proyectos.set(response.results.map(project => this.mapFromApiResponse(project)));
        this.totalProjects.set(response.count);
      },
      error: () => this.alertService.error('Error al cargar proyectos. Por favor, inténtelo de nuevo.')
    });
  }

  private buildQueryParams(): GetProyectosParams {
    const params: GetProyectosParams = {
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
  // Cualquier otro texto (p. ej. "actualización") se busca por nombre de proyecto o cliente.
  private resolveEstadoFilter(term: string): boolean | null {
    if (term.length >= 3 && 'inactivo'.startsWith(term)) return false;
    if (term.length >= 3 && 'activo'.startsWith(term)) return true;
    return null;
  }

  private mapFromApiResponse(apiResponse: ProyectoResponse): ProyectoData {
    const id_cliente = apiResponse.id_cliente;

    return {
      id_proyecto: apiResponse.id_proyecto,
      nombre_proyecto: apiResponse.nombre_proyecto,
      estado: apiResponse.estado,
      id_cliente: id_cliente,
      nombre_cliente: this.clientesMap().get(id_cliente) || 'Cliente ID: ' + id_cliente,
      fecha_creacion: apiResponse.fecha_creacion,
      fecha_modificacion: apiResponse.fecha_modificacion
    };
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
