import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField, maxLength, min, required } from '@angular/forms/signals';
import { CreatePuntoMuestreoRequest, PuntoMuestreoData } from '../../../../shared/interfaces/puntos-muestreo-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { PuntosMuestreoService } from '../../../../shared/services/puntos-muestreo.service';
import { PlantasService } from '../../../../shared/services/plantas.service';
import { EtapasService } from '../../../../shared/services/etapas.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';

interface SelectOption {
  id: number;
  nombre: string;
}

interface SamplingPointFormModel {
  id_planta: number;
  id_etapa: number;
  nombre_punto_muestreo: string;
  orden: number;
  estado: boolean;
}

/** Datos del modal: un punto para editar, o solo planta + etapa si se crea desde el flujo de la planta. */
export type SamplingPointModalData = Partial<PuntoMuestreoData> | undefined;

@Component({
  selector: 'app-sampling-point-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule],
  templateUrl: './sampling-point-modal-component.html',
  styleUrl: './sampling-point-modal-component.scss',
})

export class SamplingPointModalComponent {
  readonly data: SamplingPointModalData = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly puntosMuestreoService = inject(PuntosMuestreoService);
  private readonly plantasService = inject(PlantasService);
  private readonly etapasService = inject(EtapasService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<SamplingPointModalComponent>);

  readonly plantas = signal<SelectOption[]>([]);
  readonly etapas = signal<SelectOption[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_punto_muestreo);
  // Desde el flujo de una planta, la planta y la etapa vienen fijadas
  readonly isEtapaFixed = signal<boolean>(!this.data?.id_punto_muestreo && !!this.data?.id_etapa);
  readonly isSaving = signal<boolean>(false);

  readonly pointModel = signal<SamplingPointFormModel>({
    id_planta: this.data?.id_planta ?? 0,
    id_etapa: this.data?.id_etapa ?? 0,
    nombre_punto_muestreo: this.data?.nombre_punto_muestreo || '',
    orden: this.data?.orden ?? 1,
    estado: this.data?.id_punto_muestreo ? (this.data.estado ?? false) : true,
  });

  readonly pointForm = form(this.pointModel, (fieldPath) => {
    min(fieldPath.id_planta, 1, { message: 'La planta es requerida.' });
    min(fieldPath.id_etapa, 1, { message: 'La etapa es requerida.' });
    disabled(fieldPath.id_planta, () => this.isEtapaFixed());
    disabled(fieldPath.id_etapa, () => this.isEtapaFixed() || !this.pointModel().id_planta);
    required(fieldPath.nombre_punto_muestreo, { message: 'El nombre del punto de muestreo es requerido.' });
    maxLength(fieldPath.nombre_punto_muestreo, 255, { message: 'El nombre no puede superar los 255 caracteres.' });
    required(fieldPath.orden, { message: 'El orden es requerido.' });
    min(fieldPath.orden, 1, { message: 'El orden debe ser mayor o igual a 1.' });
  });

  nombrePuntoError = this.errorService.createFieldTracker(this.pointForm.nombre_punto_muestreo, this.backendErrors, 'nombre_punto_muestreo');
  ordenError = this.errorService.createFieldTracker(this.pointForm.orden, this.backendErrors, 'orden');

  constructor() {
    this.loadPlantas();
    const { id_planta, id_etapa } = this.pointModel();
    if (id_planta) {
      this.loadEtapas(id_planta);
    }
    if (this.isEtapaFixed() && id_etapa) {
      this.suggestNextOrden(id_etapa);
    }
  }

  // Solo se ofrecen opciones activas; al editar se añade la actual aunque esté inactiva
  private withCurrent(options: SelectOption[], id?: number, nombre?: string): SelectOption[] {
    if (id && nombre && !options.some(o => o.id === id)) {
      return [{ id, nombre }, ...options];
    }
    return options;
  }

  private loadPlantas(): void {
    this.plantasService.getPlantas({ estado: true, ordering: 'nombre_planta', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(p => ({ id: p.id_planta, nombre: p.nombre_planta }));
        this.plantas.set(this.withCurrent(options, this.data?.id_planta, this.data?.nombre_planta));
      },
      error: () => this.alertService.error('Error al cargar las plantas.')
    });
  }

  private loadEtapas(idPlanta: number): void {
    this.etapasService.getEtapas({ id_planta: idPlanta, estado: true, ordering: 'orden', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(e => ({ id: e.id_etapa, nombre: `${e.orden}. ${e.nombre_etapa}` }));
        const esLaPlantaOriginal = idPlanta === this.data?.id_planta;
        this.etapas.set(esLaPlantaOriginal ? this.withCurrent(options, this.data?.id_etapa, this.data?.nombre_etapa) : options);
      },
      error: () => this.alertService.error('Error al cargar las etapas.')
    });
  }

  onPlantaChange(idPlanta: number): void {
    this.pointModel.update(m => ({ ...m, id_etapa: 0 }));
    this.etapas.set([]);
    if (idPlanta) {
      this.loadEtapas(idPlanta);
    }
  }

  onEtapaChange(idEtapa: number): void {
    this.errorService.limpiarCampoBackend(this.backendErrors, 'nombre_punto_muestreo');
    if (!this.isEditMode() && idEtapa) {
      this.suggestNextOrden(idEtapa);
    }
  }

  /** Propone como orden el siguiente al del último punto de la etapa. */
  private suggestNextOrden(idEtapa: number): void {
    this.puntosMuestreoService.getPuntosMuestreo({ id_etapa: idEtapa, ordering: '-orden', page_size: 1 }).subscribe({
      next: (response) => {
        const ultimo = response.results[0]?.orden ?? 0;
        this.pointModel.update(m => ({ ...m, orden: ultimo + 1 }));
      }
    });
  }

  private preparePayload(): CreatePuntoMuestreoRequest {
    const model = this.pointModel();
    return {
      nombre_punto_muestreo: model.nombre_punto_muestreo.trim().replace(/\s+/g, ' '),
      orden: Number(model.orden),
      id_etapa: model.id_etapa,
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.pointForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();
    const request = this.isEditMode()
      ? this.puntosMuestreoService.updatePuntoMuestreo(this.data?.id_punto_muestreo || 0, payload)
      : this.puntosMuestreoService.createPuntoMuestreo(payload);

    request.subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success(this.isEditMode() ? 'Punto de muestreo actualizado exitosamente.' : 'Punto de muestreo creado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private markAllFieldsAsTouched(): void {
    this.pointForm.id_planta().markAsTouched();
    this.pointForm.id_etapa().markAsTouched();
    this.pointForm.nombre_punto_muestreo().markAsTouched();
    this.pointForm.orden().markAsTouched();
  }

  private handleSaveError(err: AppHttpError): void {
    this.isSaving.set(false);
    this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
    if (err.detalles) {
      this.backendErrors.set(err.detalles);
      this.markAllFieldsAsTouched();
    }
  }
}
