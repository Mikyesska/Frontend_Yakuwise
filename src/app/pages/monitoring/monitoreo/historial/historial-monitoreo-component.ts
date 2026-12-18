import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { VisorFotosComponent, VisorFotosData } from '../../../../shared/components/visor-fotos/visor-fotos.component';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { MonitoreoResponse } from '../../../../shared/interfaces/monitoreos-interface';
import { MonitoreosService } from '../../../../shared/services/monitoreos.service';
import { formatRango } from '../../../../shared/utils/medicion';

/** Mediciones registradas de una planta, con filtros. */
@Component({
  selector: 'app-historial-monitoreo-component',
  imports: [DatePipe, MatCheckboxModule, MatIconModule, MatPaginatorModule],
  templateUrl: './historial-monitoreo-component.html',
  styleUrl: './historial-monitoreo-component.scss',
})

export class HistorialMonitoreoComponent {
  private readonly monitoreosService = inject(MonitoreosService);
  private readonly dialog = inject(MatDialog);
  private loadSubscription?: Subscription;

  readonly idPlanta = input.required<number>();

  readonly monitoreos = signal<MonitoreoResponse[]>([]);
  readonly total = signal<number>(0);
  readonly loaded = signal<boolean>(false);
  readonly loadError = signal<string>('');
  readonly desde = signal<string>('');
  readonly hasta = signal<string>('');
  readonly soloFuera = signal<boolean>(false);
  readonly search = signal<string>('');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(10);

  readonly formatRango = formatRango;

  constructor() {
    effect(() => {
      this.idPlanta();
      untracked(() => this.filtrar());
    });
    inject(DestroyRef).onDestroy(() => this.loadSubscription?.unsubscribe());
  }

  /** Cualquier cambio de filtro vuelve a la primera página. */
  filtrar(): void {
    this.pageIndex.set(0);
    this.load();
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  load(): void {
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.monitoreosService.getMonitoreos({
      planta: this.idPlanta(),
      desde: this.desde(),
      hasta: this.hasta(),
      fuera_de_rango: this.soloFuera() || undefined,
      search: this.search().trim(),
      page: this.pageIndex() + 1,
      page_size: this.pageSize(),
    }).subscribe({
      next: (response) => {
        this.monitoreos.set(response.results);
        this.total.set(response.count);
        this.loadError.set('');
        this.loaded.set(true);
      },
      error: (err: AppHttpError) => {
        this.monitoreos.set([]);
        this.total.set(0);
        this.loadError.set(err.status === 403
          ? 'Tu rol no tiene acceso al historial de monitoreo.'
          : err.mensajeGeneral || 'Error al cargar el historial.');
        this.loaded.set(true);
      }
    });
  }

  verFoto(monitoreo: MonitoreoResponse): void {
    if (!monitoreo.foto) return;
    this.dialog.open<VisorFotosComponent, VisorFotosData>(VisorFotosComponent, {
      data: { titulo: `${monitoreo.nombre_parametro}: ${monitoreo.valor} ${monitoreo.unidad}`, fotos: [monitoreo.foto] },
      panelClass: 'custom-responsive-modal-photos',
    });
  }
}
