import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { TipoActividadData } from '../../../../shared/interfaces/actividades-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { TiposActividadService } from '../../../../shared/services/tipos-actividad.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-activity-type-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
  templateUrl: './activity-type-modal-component.html',
  styleUrl: './activity-type-modal-component.scss',
})

export class ActivityTypeModalComponent {
  readonly data: TipoActividadData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly tiposActividadService = inject(TiposActividadService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<ActivityTypeModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_tipo_actividad);
  readonly isSaving = signal<boolean>(false);

  readonly activityTypeModel = signal<TipoActividadData>(
    this.data?.id_tipo_actividad ? {
      nombre_tipo_actividad: this.data.nombre_tipo_actividad || '',
      descripcion: this.data.descripcion || '',
      estado: this.data.estado ?? false,
    } : {
      nombre_tipo_actividad: '',
      descripcion: '',
      estado: true,
    }
  );

  readonly activityTypeForm = form(this.activityTypeModel, (fieldPath) => {
    required(fieldPath.nombre_tipo_actividad, { message: 'El nombre del tipo de actividad es requerido.' });
    maxLength(fieldPath.nombre_tipo_actividad, 150, { message: 'El nombre no puede superar los 150 caracteres.' });
  });

  nombreTipoActividadError = this.errorService.createFieldTracker(this.activityTypeForm.nombre_tipo_actividad, this.backendErrors, 'nombre_tipo_actividad');

  private preparePayload(): TipoActividadData {
    return {
      nombre_tipo_actividad: this.activityTypeModel().nombre_tipo_actividad.trim(),
      descripcion: this.activityTypeModel().descripcion.trim(),
      estado: this.activityTypeModel().estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.activityTypeForm().invalid()) {
      this.activityTypeForm.nombre_tipo_actividad().markAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateActivityType(payload);
    } else {
      this.createActivityType(payload);
    }
  }

  private updateActivityType(apiRequest: TipoActividadData): void {
    this.tiposActividadService.updateTipoActividad(this.data?.id_tipo_actividad || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Tipo de actividad actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createActivityType(apiRequest: TipoActividadData): void {
    this.tiposActividadService.createTipoActividad(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Tipo de actividad creado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private handleSaveError(err: AppHttpError): void {
    this.isSaving.set(false);
    this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
    if (err.detalles) {
      this.backendErrors.set(err.detalles);
      this.activityTypeForm.nombre_tipo_actividad().markAsTouched();
    }
  }
}
