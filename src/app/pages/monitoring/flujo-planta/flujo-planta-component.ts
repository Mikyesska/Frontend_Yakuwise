import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { ButtonComponent } from '../../../shared/components/button/button-component/button-component';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { FlujoEtapa, FlujoHorario, FlujoLimite, FlujoParametro, FlujoPlanta, FlujoPunto } from '../../../shared/interfaces/flujo-planta-interface';
import { PlantasService } from '../../../shared/services/plantas.service';
import { PuntosMuestreoService } from '../../../shared/services/puntos-muestreo.service';
import { EtapasService } from '../../../shared/services/etapas.service';
import { AlertService } from '../../../shared/services/alert.service';
import { AppHttpError } from '../../../shared/interfaces/error-interface';
import { StageModalComponent } from '../modals/stage/stage-modal-component';
import { SamplingPointModalComponent } from '../modals/sampling-point/sampling-point-modal-component';
import { AssignParameterModalComponent, AssignParameterModalData } from '../modals/assign-parameter/assign-parameter-modal-component';

@Component({
  selector: 'app-flujo-planta-component',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTooltipModule, MatProgressSpinnerModule, ButtonComponent],
  templateUrl: './flujo-planta-component.html',
  styleUrl: './flujo-planta-component.scss',
})

export class FlujoPlantaComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly plantasService = inject(PlantasService);
  private readonly puntosMuestreoService = inject(PuntosMuestreoService);
  private readonly etapasService = inject(EtapasService);
  private readonly alertService = inject(AlertService);

  private readonly idPlanta = Number(this.route.snapshot.paramMap.get('id'));

  readonly flujo = signal<FlujoPlanta | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly notFound = signal<boolean>(false);
  readonly selectedEtapaId = signal<number | null>(null);

  readonly selectedEtapa = computed<FlujoEtapa | null>(() => {
    const etapas = this.flujo()?.etapas ?? [];
    return etapas.find(e => e.id_etapa === this.selectedEtapaId()) ?? null;
  });

  constructor() {
    this.loadFlujo();
  }

  loadFlujo(): void {
    this.plantasService.getFlujo(this.idPlanta).subscribe({
      next: (flujo) => {
        this.flujo.set(flujo);
        this.isLoading.set(false);
        // Mantiene la etapa seleccionada tras recargar; si no existe, selecciona la primera
        const sigueExistiendo = flujo.etapas.some(e => e.id_etapa === this.selectedEtapaId());
        if (!sigueExistiendo) {
          this.selectedEtapaId.set(flujo.etapas[0]?.id_etapa ?? null);
        }
      },
      error: (err: AppHttpError) => {
        this.isLoading.set(false);
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.alertService.error(err.mensajeGeneral || 'Error al cargar el flujo de la planta.');
        }
      }
    });
  }

  selectEtapa(etapa: FlujoEtapa): void {
    this.selectedEtapaId.set(etapa.id_etapa);
  }

  // ---------- Resúmenes para las tarjetas
  countParametros(etapa: FlujoEtapa): number {
    return etapa.puntos.reduce((total, punto) => total + punto.parametros.length, 0);
  }

  /** Parámetros sin horario: el operador no los ve en su hoja de registro. */
  countSinHorario(etapa: FlujoEtapa): number {
    return etapa.puntos.reduce(
      (total, punto) => total + punto.parametros.filter((p) => p.horarios.length === 0).length,
      0,
    );
  }

  plural(cantidad: number, singular: string, plural: string): string {
    return `${cantidad} ${cantidad === 1 ? singular : plural}`;
  }

  formatLimite(limite: FlujoLimite | null, unidad: string): string {
    if (!limite) return 'Sin límite';
    const { limite_inferior: inf, limite_superior: sup } = limite;
    if (inf !== null && sup !== null) return `${inf} – ${sup} ${unidad}`;
    if (sup !== null) return `≤ ${sup} ${unidad}`;
    return `≥ ${inf} ${unidad}`;
  }

  // ---------- Etapas
  openStageModal(etapa?: FlujoEtapa): void {
    const planta = this.flujo();
    if (!planta) return;
    const data = etapa
      ? { ...etapa, id_planta: planta.id_planta, nombre_planta: planta.nombre_planta }
      : { id_planta: planta.id_planta, nombre_planta: planta.nombre_planta };

    this.dialog.open(StageModalComponent, {
      data,
      disableClose: true,
      panelClass: 'custom-responsive-modal-stage'
    }).afterClosed().subscribe((result) => {
      if (result) {
        if (!etapa) this.selectedEtapaId.set(result.id_etapa);
        this.loadFlujo();
      }
    });
  }

  deleteEtapa(etapa: FlujoEtapa): void {
    const parametros = this.countParametros(etapa);
    const detalle = etapa.puntos.length
      ? ` También se eliminarán sus ${this.plural(etapa.puntos.length, 'punto de muestreo', 'puntos de muestreo')}`
        + (parametros ? ` y ${this.plural(parametros, 'parámetro asignado', 'parámetros asignados')}.` : '.')
      : '';
    this.confirm({
      title: 'Eliminar etapa',
      message: `Se eliminará la etapa "${etapa.nombre_etapa}".${detalle} Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
    }, () => {
      this.etapasService.deleteEtapa(etapa.id_etapa).subscribe({
        next: () => {
          this.alertService.success('Etapa eliminada.', 1500);
          this.loadFlujo();
        },
        error: (err: AppHttpError) => this.alertService.error(err.mensajeGeneral || 'No se pudo eliminar la etapa.')
      });
    });
  }

  // ---------- Puntos de muestreo
  openPointModal(etapa: FlujoEtapa, punto?: FlujoPunto): void {
    const planta = this.flujo();
    if (!planta) return;
    const base = {
      id_planta: planta.id_planta,
      nombre_planta: planta.nombre_planta,
      id_etapa: etapa.id_etapa,
      nombre_etapa: `${etapa.orden}. ${etapa.nombre_etapa}`,
    };

    this.dialog.open(SamplingPointModalComponent, {
      data: punto ? { ...base, ...punto } : base,
      disableClose: true,
      panelClass: 'custom-responsive-modal-sampling-point'
    }).afterClosed().subscribe((result) => {
      if (result) this.loadFlujo();
    });
  }

  deletePunto(punto: FlujoPunto): void {
    const detalle = punto.parametros.length
      ? ` También se quitarán sus ${this.plural(punto.parametros.length, 'parámetro asignado', 'parámetros asignados')}.`
      : '';
    this.confirm({
      title: 'Eliminar punto de muestreo',
      message: `Se eliminará el punto "${punto.nombre_punto_muestreo}".${detalle} Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
    }, () => {
      this.puntosMuestreoService.deletePuntoMuestreo(punto.id_punto_muestreo).subscribe({
        next: () => {
          this.alertService.success('Punto de muestreo eliminado.', 1500);
          this.loadFlujo();
        },
        error: (err: AppHttpError) => this.alertService.error(err.mensajeGeneral || 'No se pudo eliminar el punto de muestreo.')
      });
    });
  }

  // ---------- Parámetros del punto
  openAssignModal(punto: FlujoPunto, parametro?: FlujoParametro): void {
    const data: AssignParameterModalData = {
      id_punto_muestreo: punto.id_punto_muestreo,
      nombre_punto_muestreo: punto.nombre_punto_muestreo,
      parametro,
      idsAsignados: punto.parametros.map(p => p.id_parametro),
    };

    this.dialog.open(AssignParameterModalComponent, {
      data,
      disableClose: true,
      panelClass: 'custom-responsive-modal-assign-parameter'
    }).afterClosed().subscribe((result) => {
      if (result) this.loadFlujo();
    });
  }

  private confirm(data: ConfirmDialogData, onConfirm: () => void): void {
    this.dialog.open(ConfirmDialogComponent, { data, panelClass: 'custom-responsive-modal-confirm' })
      .afterClosed()
      .subscribe((confirmado) => {
        if (confirmado) onConfirm();
      });
  }

  removeParametro(punto: FlujoPunto, parametro: FlujoParametro): void {
    this.confirm({
      title: 'Quitar parámetro',
      message: `Se quitará "${parametro.nombre_parametro}" del punto "${punto.nombre_punto_muestreo}", con su límite y sus horarios de medición.`,
      confirmLabel: 'Quitar',
    }, () => {
      this.puntosMuestreoService.quitarParametro(punto.id_punto_muestreo, parametro.id_parametro).subscribe({
        next: () => {
          this.alertService.success('Parámetro quitado del punto.', 1500);
          this.loadFlujo();
        },
        error: (err: AppHttpError) => this.alertService.error(err.mensajeGeneral || 'No se pudo quitar el parámetro.')
      });
    });
  }

  removeHorario(parametro: FlujoParametro, horario: FlujoHorario): void {
    this.confirm({
      title: 'Quitar horario',
      message: `Se dejará de medir "${parametro.nombre_parametro}" a las ${horario.hora} (${horario.nombre_frecuencia.toLowerCase()}).`,
      confirmLabel: 'Quitar',
    }, () => {
      this.puntosMuestreoService.quitarHorario(horario.id_parametro_punto_muestreo).subscribe({
        next: () => {
          this.alertService.success('Horario quitado.', 1500);
          this.loadFlujo();
        },
        error: (err: AppHttpError) => this.alertService.error(err.mensajeGeneral || 'No se pudo quitar el horario.')
      });
    });
  }
}
