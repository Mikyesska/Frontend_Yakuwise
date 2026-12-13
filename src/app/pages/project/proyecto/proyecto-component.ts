import { Component, computed, inject, signal } from '@angular/core';
import { ButtonComponent } from '../../../shared/components/button/button-component/button-component';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ProyectosService } from '../../../shared/services/proyectos.service';
import { ProyectoData, ProyectoResponse, ProyectosListResponse, Cliente } from '../../../shared/interfaces/proyectos-interface';
import { ClienteService } from '../../../shared/services/cliente.service';
import { ProjectModalComponent } from '../modals/project/project-modal-component';
import { MatDialog } from '@angular/material/dialog';


@Component({
  selector: 'app-proyecto-component',
  imports: [ButtonComponent, RouterLink, MatFormFieldModule, MatInputModule, MatTableModule, MatSortModule, MatPaginatorModule, MatTooltipModule, FormsModule, MatIconModule, MatButtonModule],
  templateUrl: './proyecto-component.html',
  styleUrl: './proyecto-component.scss',
})

export class ProyectoComponent {
  private readonly proyectosService = inject(ProyectosService);
  private readonly clienteService = inject(ClienteService);
  private readonly clientesMap = signal<Map<number, string>>(new Map());
  private readonly dialog = inject(MatDialog);
  
  proyectos = signal<ProyectoData[]>([]); 
  searchTerm = signal<string>('');
  pageSize = signal<number>(5);
  pageIndex = signal<number>(1);
  totalProjects = signal<number>(0);
  paginatorPageIndex = computed(() => this.pageIndex() - 1);
  activeSort = signal<Sort>({ active: '', direction: '' });

  constructor() {
    this.loadClientes();
  }

  loadClientes(): void {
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

  displayedColumns: string[] = ['id_proyecto', 'nombre_proyecto', 'clientes', 'estado', 'action'];
  projects = signal<ProyectoData[]>([]);

  displayedProjects = computed(() => {
    const currentProjects = this.proyectos();
    const search = this.searchTerm().toLowerCase().trim();
    let result = [...currentProjects];
    if (search) {
      result = currentProjects.filter(project => {
        const projectNameLower = project.nombre_proyecto?.toLowerCase() || '';
        const projectClientsNames = project.clientes?.map(c => c.nombre_cliente.toLowerCase()).join(' ') || '';
        const projectStateStr = project.estado ? 'activo' : 'inactivo';
        const projectIdStr = project.id_proyecto?.toString() || '';
        if (['activo', 'inactivo'].includes(search)) return projectStateStr === search;
        if (['act', 'activ', 'activo'].includes(search)) return projectStateStr === 'activo';
        if (['inac', 'ina', 'inactiv', 'inactivo'].includes(search)) return projectStateStr === 'inactivo';
        return projectNameLower.includes(search) || projectClientsNames.includes(search) || projectIdStr.includes(search);
      });
    }
    const sort = this.activeSort();
    if (sort.active && sort.direction) {
      const direction = sort.direction === 'asc' ? 1 : -1;
      result = [...result].sort((a, b) => {
        const valueA = this.getProjectValue(a, sort.active);
        const valueB = this.getProjectValue(b, sort.active);
        if (typeof valueA === 'number' && typeof valueB === 'number') {
          return (valueA - valueB) * direction;
        }
        return String(valueA ?? '').localeCompare(String(valueB ?? ''), 'es') * direction;
      });
    }
    return result;
  });

  onSearchChange(value: string): void {
    this.searchTerm.set(value ?? '');
    this.loadProjects();
  }
  
  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadProjects();
  }
  
  loadProjects(): void {
    console.log('Cargando proyectos con búsqueda:', this.searchTerm());
    console.log('Página:', this.pageIndex(), 'Tamaño:', this.pageSize());
    
    const rawSearch = this.searchTerm().toLowerCase().trim(); 
    const palabrasEstado = ['activo', 'inactivo', 'act', 'inac', 'ina', 'activ', 'inactiv']; 
    const esBusquedaDeEstado = palabrasEstado.includes(rawSearch); 
    const apiSearchParam = esBusquedaDeEstado ? undefined : (this.searchTerm() || undefined);
    
    this.proyectosService.getProyectos({ 
      search: apiSearchParam,
      ordering: 'id_proyecto', 
      page: this.pageIndex(), 
      page_size: this.pageSize(), 
    }).subscribe({
      next: (response: ProyectosListResponse) => {
        const mappedProjects = response.results.map(project => this.mapFromApiResponse(project));
        console.log('Proyectos mapeados:', mappedProjects);
        this.proyectos.set(mappedProjects);
        this.totalProjects.set(response.count);

      },
      error: (error: any) => {
        console.error('Error al cargar proyectos:', error);
      }
    });
  }
  private getProjectValue(project: ProyectoData, field: string): string | number {
    switch (field) {
      case 'id_proyecto': return project.id_proyecto ?? '';
      case 'nombre_proyecto': return project.nombre_proyecto ?? '';
      case 'clientes': return project.clientes?.map(c => c.nombre_cliente).join(' ') ?? '';
      case 'id_cliente': return project.id_cliente ?? '';
      default: return '';
    }
  }
  onSortChange(sort: Sort): void { 
    this.activeSort.set(sort);
  }

  private mapFromApiResponse(apiResponse: ProyectoResponse): ProyectoData { 
    return { 
      id_proyecto: apiResponse.id_proyecto, 
      nombre_proyecto: apiResponse.nombre_proyecto,
      id_cliente: apiResponse.id_cliente,
      clientes: this.resolveClientes(apiResponse),
      estado: apiResponse.estado,
    }; 
  }

  private resolveClientes(apiResponse: ProyectoResponse): Cliente[] {
    if (apiResponse.clientes && apiResponse.clientes.length > 0) {
      return apiResponse.clientes;
    }

    const idCliente = apiResponse.id_cliente;
    if (idCliente !== undefined && idCliente !== null) {
      const nombre = this.clientesMap().get(idCliente) || `Cliente ID: ${idCliente}`;
      return [{ id_cliente: idCliente, nombre_cliente: nombre }];
    }

    return [];
  }

  createProject(project?: ProyectoData): void {
    this.openModalCreateProject(project);
  }

  private openModalCreateProject(project?: ProyectoData): void { 
    const dialogRef = this.dialog.open(ProjectModalComponent, { 
      width:'27rem',
      height: 'max-content',
      data: project, 
      disableClose: true,
    }); 

    dialogRef.afterClosed().subscribe((result) => { 
      if (result && result.action !== 'cancel') { 
        this.loadProjects(); 
      } 
    }); 
  }

}
