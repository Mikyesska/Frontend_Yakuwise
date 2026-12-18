import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ButtonComponent } from '../../../shared/components/button/button-component/button-component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { VisorFotosComponent, VisorFotosData } from '../../../shared/components/visor-fotos/visor-fotos.component';
import { Actividad, TipoActividadResponse } from '../../../shared/interfaces/actividades-interface';
import { AppHttpError } from '../../../shared/interfaces/error-interface';
import { PlantaResponse } from '../../../shared/interfaces/plantas-interface';
import { ActividadesService } from '../../../shared/services/actividades.service';
import { AlertService } from '../../../shared/services/alert.service';
import { PlantasService } from '../../../shared/services/plantas.service';
import { TiposActividadService } from '../../../shared/services/tipos-actividad.service';
import { ActivityModalComponent, ActivityModalData } from '../modals/activity/activity-modal-component';

const CLAVE_PLANTA = 'actividad_planta';
/** Igual que en las mediciones: se puede anotar hasta 7 días atrás. */
const DIAS_ATRAS = 7;

/** Bitácora de actividades de la planta, con fotos como evidencia. */
@Component({
  selector: 'app-actividad-component',
  imports: [ButtonComponent, DatePipe, RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule, MatPaginatorModule, MatProgressSpinnerModule, MatSelectModule, MatTooltipModule],
  templateUrl: './actividad-component.html',
  styleUrl: './actividad-component.scss',
})

export class ActividadComponent {
  private readonly plantasService = inject(PlantasService);
  private readonly actividadesService = inject(ActividadesService);
  private readonly tiposService = inject(TiposActividadService);
  private readonly alertService = inject(AlertService);
  private readonly dialog = inject(MatDialog);
  private loadSubscription?: Subscription;
  private busqueda?: ReturnType<typeof setTimeout>;

  readonly plantas = signal<PlantaResponse[]>([]);
  readonly tipos = signal<TipoActividadResponse[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly selectedPlanta = signal<number | null>(null);
  readonly planta = computed(() => this.plantas().find(p => p.id_planta === this.selectedPlanta()) ?? null);

  readonly actividades = signal<Actividad[]>([]);
  readonly total = signal<number>(0);
  readonly loaded = signal<boolean>(false);
  readonly listError = signal<string>('');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(10);

  readonly desde = signal<string>('');
  readonly hasta = signal<string>('');
  readonly tipo = signal<number | null>(null);
  readonly search = signal<string>('');

  constructor() {
    this.loadPlantas();
    this.tiposService.getTiposActividad({ ordering: 'nombre_tipo_actividad', page_size: 100 }).subscribe({
      next: (response) => this.tipos.set(response.results),
      error: () => this.alertService.error('No se pudieron cargar los tipos de actividad.'),
    });
    inject(DestroyRef).onDestroy(() => {
      this.loadSubscription?.unsubscribe();
      clearTimeout(this.busqueda);
    });
  }

  loadPlantas(): void {
    this.isLoading.set(true);
    this.loadError.set('');
    this.plantasService.getPlantas({ estado: true, ordering: 'nombre_planta', page_size: 100 }).subscribe({
      next: (response) => {
        this.plantas.set(response.results);
        const ultima = Number(localStorage.getItem(CLAVE_PLANTA));
        const planta = response.results.find(p => p.id_planta === ultima) ?? response.results[0];
        this.selectedPlanta.set(planta?.id_planta ?? null);
        this.isLoading.set(false);
        this.cargar();
      },
      error: (err: AppHttpError) => {
        this.loadError.set(err.mensajeGeneral || 'Error al cargar las plantas.');
        this.isLoading.set(false);
      }
    });
  }

  selectPlanta(id: number): void {
    this.selectedPlanta.set(id);
    localStorage.setItem(CLAVE_PLANTA, String(id));
    this.filtrar();
  }

  filtrar(): void {
    this.pageIndex.set(0);
    this.cargar();
  }

  buscar(texto: string): void {
    this.search.set(texto);
    clearTimeout(this.busqueda);
    this.busqueda = setTimeout(() => this.filtrar(), 350);
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.cargar();
  }

  cargar(): void {
    const planta = this.selectedPlanta();
    if (!planta) return;
    this.listError.set('');
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.actividadesService.getActividades({
      planta,
      tipo: this.tipo() ?? undefined,
      desde: this.desde(),
      hasta: this.hasta(),
      search: this.search().trim(),
      page: this.pageIndex() + 1,
      page_size: this.pageSize(),
    }).subscribe({
      next: (response) => {
        this.actividades.set(response.results);
        this.total.set(response.count);
        this.loaded.set(true);
      },
      error: (err: AppHttpError) => {
        this.loaded.set(true);
        this.listError.set(err.status === 403
          ? 'Tu rol no tiene acceso a las actividades.'
          : err.mensajeGeneral || 'Error al cargar las actividades.');
      }
    });
  }

  abrir(actividad?: Actividad): void {
    const planta = this.planta();
    if (!planta) return;
    this.dialog.open<ActivityModalComponent, ActivityModalData, boolean>(ActivityModalComponent, {
      data: { planta, tipos: this.tipos(), hoy: fechaLocal(new Date()), diasAtras: DIAS_ATRAS, actividad },
      disableClose: true,
      panelClass: 'custom-responsive-modal-activity',
    }).afterClosed().subscribe(guardado => {
      if (guardado) this.cargar();
    });
  }

  eliminar(actividad: Actividad): void {
    const fotos = actividad.fotos.length;
    this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
      data: {
        title: 'Eliminar actividad',
        message: `Se eliminará "${actividad.nombre_tipo_actividad}" del ${formatoFecha(actividad.fecha_actividad)}`
          + (fotos ? ` con ${fotos === 1 ? 'su foto' : `sus ${fotos} fotos`}.` : '.'),
        confirmLabel: 'Eliminar',
      },
      panelClass: 'custom-responsive-modal-confirm',
    }).afterClosed().subscribe(confirmado => {
      if (!confirmado) return;
      this.actividadesService.eliminar(actividad.id_actividad).subscribe({
        next: () => {
          this.alertService.success('Actividad eliminada.', 2000);
          // Si era la última de la página, se vuelve a la anterior
          if (this.actividades().length === 1 && this.pageIndex() > 0) this.pageIndex.update(i => i - 1);
          this.cargar();
        },
        error: (err: AppHttpError) => this.alertService.error(err.mensajeGeneral || 'No se pudo eliminar la actividad.'),
      });
    });
  }

  verFotos(actividad: Actividad, indice: number): void {
    this.dialog.open<VisorFotosComponent, VisorFotosData>(VisorFotosComponent, {
      data: { titulo: actividad.nombre_tipo_actividad, fotos: actividad.fotos, indice },
      panelClass: 'custom-responsive-modal-photos',
    });
  }
}

function fechaLocal(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function formatoFecha(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}
