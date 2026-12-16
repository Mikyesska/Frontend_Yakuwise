import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, Subscription } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AnormalidadResponse, EstadoAnormalidad, GetAnormalidadesParams, ResumenAnormalidades } from '../../../shared/interfaces/anormalidades-interface';
import { AppHttpError } from '../../../shared/interfaces/error-interface';
import { ProyectoResponse } from '../../../shared/interfaces/proyectos-interface';
import { AnormalidadesService } from '../../../shared/services/anormalidades.service';
import { NotificacionesService } from '../../../shared/services/notificaciones.service';
import { ProyectosService } from '../../../shared/services/proyectos.service';
import { formatRango } from '../../../shared/utils/medicion';
import { AbnormalityModalComponent } from '../modals/abnormality/abnormality-modal-component';

interface OpcionEstado {
  valor: EstadoAnormalidad | '';
  nombre: string;
  vacio: string;
}

@Component({
  selector: 'app-anormalidad-component',
  imports: [DatePipe, RouterLink, MatIconModule, MatPaginatorModule, MatProgressSpinnerModule],
  templateUrl: './anormalidad-component.html',
  styleUrl: './anormalidad-component.scss',
})

export class AnormalidadComponent {
  private readonly anormalidadesService = inject(AnormalidadesService);
  private readonly proyectosService = inject(ProyectosService);
  private readonly notificacionesService = inject(NotificacionesService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private loadSubscription?: Subscription;
  private resumenSubscription?: Subscription;
  private readonly ultimoAviso = computed(() => this.notificacionesService.notificaciones()[0]?.id_notificacion ?? 0);

  readonly estados: OpcionEstado[] = [
    { valor: 'PENDIENTE', nombre: 'Pendientes', vacio: 'No hay anormalidades pendientes de atender.' },
    { valor: 'EN_ATENCION', nombre: 'En atención', vacio: 'No hay anormalidades en atención.' },
    { valor: 'CERRADA', nombre: 'Cerradas', vacio: 'Todavía no se ha cerrado ninguna anormalidad.' },
    { valor: '', nombre: 'Todas', vacio: 'No hay anormalidades registradas.' },
  ];

  readonly anormalidades = signal<AnormalidadResponse[]>([]);
  readonly proyectos = signal<ProyectoResponse[]>([]);
  readonly resumen = signal<ResumenAnormalidades | null>(null);
  readonly total = signal<number>(0);
  readonly loaded = signal<boolean>(false);
  readonly loadError = signal<string>('');
  readonly estado = signal<OpcionEstado>(this.estados[0]);
  readonly proyecto = signal<string>('');
  readonly desde = signal<string>('');
  readonly hasta = signal<string>('');
  readonly search = signal<string>('');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(10);

  readonly formatRango = formatRango;

  constructor() {
    // Carga inicial y cada vez que la campana recibe un aviso nuevo
    effect(() => {
      this.ultimoAviso();
      untracked(() => this.load());
    });
    this.proyectosService.getProyectos({ ordering: 'nombre_proyecto', page_size: 100 }).subscribe({
      next: ({ results }) => this.proyectos.set(results),
      // Sin la lista solo se pierde ese filtro
      error: () => undefined,
    });

    // El detalle vive en la URL (?id=5): así lo abren la lista, la campana y el correo
    this.route.queryParamMap.pipe(
      map(params => Number(params.get('id')) || null),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(id => {
      if (id) this.abrirDetalle(id);
    });
    inject(DestroyRef).onDestroy(() => {
      this.loadSubscription?.unsubscribe();
      this.resumenSubscription?.unsubscribe();
    });
  }

  cantidad(valor: EstadoAnormalidad | ''): number | null {
    const resumen = this.resumen();
    if (!resumen) return null;
    return valor ? resumen[valor] : resumen.PENDIENTE + resumen.EN_ATENCION + resumen.CERRADA;
  }

  hayFiltros(): boolean {
    return !!(this.proyecto() || this.desde() || this.hasta() || this.search().trim());
  }

  /** Cualquier cambio de filtro vuelve a la primera página. */
  filtrar(): void {
    this.pageIndex.set(0);
    this.load();
  }

  selectEstado(opcion: OpcionEstado): void {
    this.estado.set(opcion);
    this.filtrar();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  verDetalle(id: number): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { id } });
  }

  load(): void {
    const filtros: GetAnormalidadesParams = {
      proyecto: Number(this.proyecto()) || undefined,
      desde: this.desde(),
      hasta: this.hasta(),
      search: this.search().trim(),
    };
    this.resumenSubscription?.unsubscribe();
    this.resumenSubscription = this.anormalidadesService.getResumen(filtros).subscribe({
      next: (resumen) => this.resumen.set(resumen),
      error: () => this.resumen.set(null),
    });
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.anormalidadesService.getAnormalidades({
      ...filtros,
      estado: this.estado().valor,
      page: this.pageIndex() + 1,
      page_size: this.pageSize(),
    }).subscribe({
      next: ({ results, count }) => {
        this.anormalidades.set(results);
        this.total.set(count);
        this.loadError.set('');
        this.loaded.set(true);
      },
      error: (err: AppHttpError) => {
        if (err.status === 404 && this.pageIndex() > 0) {
          // La última página quedó vacía al atender lo que había en ella
          this.filtrar();
          return;
        }
        this.anormalidades.set([]);
        this.total.set(0);
        this.loadError.set(err.status === 403
          ? 'Tu rol no tiene acceso a las anormalidades.'
          : err.mensajeGeneral || 'Error al cargar las anormalidades.');
        this.loaded.set(true);
      }
    });
  }

  private abrirDetalle(id: number): void {
    this.dialog.open(AbnormalityModalComponent, {
      data: id,
      panelClass: 'custom-responsive-modal-abnormality',
      autoFocus: 'dialog',
    }).afterClosed().subscribe(() => {
      // Si se salió de la pantalla con "atrás" no hay URL que limpiar
      if (this.route.snapshot.queryParamMap.get('id') === String(id)) {
        this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      }
      this.load();
    });
  }
}
