import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { CreateFrecuenciaRequest, FrecuenciaData } from '../../../../shared/interfaces/frecuencias-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { FrecuenciasService } from '../../../../shared/services/frecuencias.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-frequency-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, MatButtonToggleModule, AlfanumericoDirective],
  templateUrl: './frequency-modal-component.html',
  styleUrl: './frequency-modal-component.scss',
})

export class FrequencyModalComponent {
  readonly data: FrecuenciaData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly frecuenciasService = inject(FrecuenciasService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<FrequencyModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_frecuencia);
  readonly isSaving = signal<boolean>(false);

  readonly dias = [
    { valor: 1, corto: 'Lu', nombre: 'Lunes' },
    { valor: 2, corto: 'Ma', nombre: 'Martes' },
    { valor: 3, corto: 'Mi', nombre: 'Miércoles' },
    { valor: 4, corto: 'Ju', nombre: 'Jueves' },
    { valor: 5, corto: 'Vi', nombre: 'Viernes' },
    { valor: 6, corto: 'Sá', nombre: 'Sábado' },
    { valor: 7, corto: 'Do', nombre: 'Domingo' },
  ];

  readonly frequencyModel = signal<FrecuenciaData>(
    this.data?.id_frecuencia ? {
      nombre_frecuencia: this.data.nombre_frecuencia || '',
      abreviatura: this.data.abreviatura || '',
      descripcion: this.data.descripcion || '',
      dias_semana: this.data.dias_semana ?? [],
      estado: this.data.estado ?? false,
    } : {
      nombre_frecuencia: '',
      abreviatura: '',
      descripcion: '',
      dias_semana: [1, 2, 3, 4, 5, 6, 7],
      estado: true,
    }
  );

  readonly frequencyForm = form(this.frequencyModel, (fieldPath) => {
    required(fieldPath.nombre_frecuencia, { message: 'El nombre de la frecuencia es requerido.' });
    maxLength(fieldPath.nombre_frecuencia, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
    required(fieldPath.abreviatura, { message: 'La abreviatura es requerida.' });
    maxLength(fieldPath.abreviatura, 10, { message: 'La abreviatura no puede superar los 10 caracteres.' });
  });

  nombreFrecuenciaError = this.errorService.createFieldTracker(this.frequencyForm.nombre_frecuencia, this.backendErrors, 'nombre_frecuencia');
  abreviaturaError = this.errorService.createFieldTracker(this.frequencyForm.abreviatura, this.backendErrors, 'abreviatura');

  private preparePayload(): CreateFrecuenciaRequest {
    const model = this.frequencyModel();
    return {
      nombre_frecuencia: model.nombre_frecuencia.trim(),
      abreviatura: model.abreviatura.trim().replace(/\s+/g, ' '),
      descripcion: model.descripcion.trim(),
      dias_semana: model.dias_semana,
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.frequencyForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateFrequency(payload);
    } else {
      this.createFrequency(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.frequencyForm.nombre_frecuencia().markAsTouched();
    this.frequencyForm.abreviatura().markAsTouched();
  }

  private updateFrequency(apiRequest: CreateFrecuenciaRequest): void {
    this.frecuenciasService.updateFrecuencia(this.data?.id_frecuencia || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Frecuencia actualizada exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createFrequency(apiRequest: CreateFrecuenciaRequest): void {
    this.frecuenciasService.createFrecuencia(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Frecuencia creada exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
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
