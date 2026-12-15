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
import { CreateEtapaRequest, EtapaData } from '../../../../shared/interfaces/etapas-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { EtapasService } from '../../../../shared/services/etapas.service';
import { PlantasService } from '../../../../shared/services/plantas.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';

interface SelectOption {
  id: number;
  nombre: string;
}

/** Datos del modal: una etapa para editar, o solo la planta si se crea desde el flujo de la planta. */
export type StageModalData = Partial<EtapaData> | undefined;

@Component({
  selector: 'app-stage-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule],
  templateUrl: './stage-modal-component.html',
  styleUrl: './stage-modal-component.scss',
})

export class StageModalComponent {
  readonly data: StageModalData = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly etapasService = inject(EtapasService);
  private readonly plantasService = inject(PlantasService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<StageModalComponent>);

  readonly plantas = signal<SelectOption[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_etapa);
  // Desde el flujo de una planta, la planta viene fijada
  readonly isPlantaFixed = signal<boolean>(!this.data?.id_etapa && !!this.data?.id_planta);
  readonly isSaving = signal<boolean>(false);

  readonly stageModel = signal<EtapaData>({
    nombre_etapa: this.data?.nombre_etapa || '',
    orden: this.data?.orden ?? 1,
    id_planta: this.data?.id_planta ?? 0,
    estado: this.data?.id_etapa ? (this.data.estado ?? false) : true,
  });

  readonly stageForm = form(this.stageModel, (fieldPath) => {
    required(fieldPath.nombre_etapa, { message: 'El nombre de la etapa es requerido.' });
    maxLength(fieldPath.nombre_etapa, 255, { message: 'El nombre no puede superar los 255 caracteres.' });
    required(fieldPath.orden, { message: 'El orden es requerido.' });
    min(fieldPath.orden, 1, { message: 'El orden debe ser mayor o igual a 1.' });
    min(fieldPath.id_planta, 1, { message: 'La planta es requerida.' });
    disabled(fieldPath.id_planta, () => this.isPlantaFixed());
  });

  nombreEtapaError = this.errorService.createFieldTracker(this.stageForm.nombre_etapa, this.backendErrors, 'nombre_etapa');
  ordenError = this.errorService.createFieldTracker(this.stageForm.orden, this.backendErrors, 'orden');

  constructor() {
    this.loadPlantas();
    if (this.isPlantaFixed()) {
      this.suggestNextOrden(this.stageModel().id_planta);
    }
  }

  // Solo se ofrecen plantas activas; al editar se añade la actual aunque esté inactiva
  private loadPlantas(): void {
    this.plantasService.getPlantas({ estado: true, ordering: 'nombre_planta', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(p => ({ id: p.id_planta, nombre: p.nombre_planta }));
        const currentId = this.data?.id_planta;
        if (currentId && this.data?.nombre_planta && !options.some(o => o.id === currentId)) {
          options.unshift({ id: currentId, nombre: this.data.nombre_planta });
        }
        this.plantas.set(options);
      },
      error: () => this.alertService.error('Error al cargar las plantas.')
    });
  }

  onPlantaChange(idPlanta: number): void {
    this.errorService.limpiarCampoBackend(this.backendErrors, 'nombre_etapa');
    if (!this.isEditMode() && idPlanta) {
      this.suggestNextOrden(idPlanta);
    }
  }

  /** Propone como orden el siguiente al de la última etapa de la planta. */
  private suggestNextOrden(idPlanta: number): void {
    this.etapasService.getEtapas({ id_planta: idPlanta, ordering: '-orden', page_size: 1 }).subscribe({
      next: (response) => {
        const ultimo = response.results[0]?.orden ?? 0;
        this.stageModel.update(m => ({ ...m, orden: ultimo + 1 }));
      }
    });
  }

  private preparePayload(): CreateEtapaRequest {
    const model = this.stageModel();
    return {
      nombre_etapa: model.nombre_etapa.trim().replace(/\s+/g, ' '),
      orden: Number(model.orden),
      id_planta: model.id_planta,
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.stageForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();
    const request = this.isEditMode()
      ? this.etapasService.updateEtapa(this.data?.id_etapa || 0, payload)
      : this.etapasService.createEtapa(payload);

    request.subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success(this.isEditMode() ? 'Etapa actualizada exitosamente.' : 'Etapa creada exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private markAllFieldsAsTouched(): void {
    this.stageForm.nombre_etapa().markAsTouched();
    this.stageForm.orden().markAsTouched();
    this.stageForm.id_planta().markAsTouched();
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
