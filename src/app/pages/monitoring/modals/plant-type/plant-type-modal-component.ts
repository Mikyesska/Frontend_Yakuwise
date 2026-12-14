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
import { CreateTipoPlantaRequest, TipoPlantaData } from '../../../../shared/interfaces/tipos-planta-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { TiposPlantaService } from '../../../../shared/services/tipos-planta.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-plant-type-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
  templateUrl: './plant-type-modal-component.html',
  styleUrl: './plant-type-modal-component.scss',
})

export class PlantTypeModalComponent {
  readonly data: TipoPlantaData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly tiposPlantaService = inject(TiposPlantaService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<PlantTypeModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_tipo_planta);
  readonly isSaving = signal<boolean>(false);

  readonly plantTypeModel = signal<TipoPlantaData>(
    this.data?.id_tipo_planta ? {
      nombre_tipo_planta: this.data.nombre_tipo_planta || '',
      estado: this.data.estado ?? false,
    } : {
      nombre_tipo_planta: '',
      estado: true,
    }
  );

  readonly plantTypeForm = form(this.plantTypeModel, (fieldPath) => {
    required(fieldPath.nombre_tipo_planta, { message: 'El nombre del tipo de planta es requerido.' });
    maxLength(fieldPath.nombre_tipo_planta, 250, { message: 'El nombre no puede superar los 250 caracteres.' });
  });

  nombreTipoPlantaError = this.errorService.createFieldTracker(this.plantTypeForm.nombre_tipo_planta, this.backendErrors, 'nombre_tipo_planta');

  private preparePayload(): CreateTipoPlantaRequest {
    return {
      nombre_tipo_planta: this.plantTypeModel().nombre_tipo_planta.trim(),
      estado: this.plantTypeModel().estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.plantTypeForm().invalid()) {
      this.plantTypeForm.nombre_tipo_planta().markAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updatePlantType(payload);
    } else {
      this.createPlantType(payload);
    }
  }

  private updatePlantType(apiRequest: CreateTipoPlantaRequest): void {
    this.tiposPlantaService.updateTipoPlanta(this.data?.id_tipo_planta || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Tipo de planta actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createPlantType(apiRequest: CreateTipoPlantaRequest): void {
    this.tiposPlantaService.createTipoPlanta(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Tipo de planta creado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private handleSaveError(err: AppHttpError): void {
    this.isSaving.set(false);
    this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
    if (err.detalles) {
      this.backendErrors.set(err.detalles);
      this.plantTypeForm.nombre_tipo_planta().markAsTouched();
    }
  }
}
