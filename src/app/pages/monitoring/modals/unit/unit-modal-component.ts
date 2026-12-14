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
import { CreateUnidadMedidaRequest, UnidadMedidaData } from '../../../../shared/interfaces/unidades-medida-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { UnidadesMedidaService } from '../../../../shared/services/unidades-medida.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-unit-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
  templateUrl: './unit-modal-component.html',
  styleUrl: './unit-modal-component.scss',
})

export class UnitModalComponent {
  readonly data: UnidadMedidaData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<UnitModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_unidad_medida);
  readonly isSaving = signal<boolean>(false);

  readonly unitModel = signal<UnidadMedidaData>(
    this.data?.id_unidad_medida ? {
      nombre_unidad_medida: this.data.nombre_unidad_medida || '',
      abreviatura: this.data.abreviatura || '',
      estado: this.data.estado ?? false,
    } : {
      nombre_unidad_medida: '',
      abreviatura: '',
      estado: true,
    }
  );

  readonly unitForm = form(this.unitModel, (fieldPath) => {
    required(fieldPath.nombre_unidad_medida, { message: 'El nombre de la unidad de medida es requerido.' });
    maxLength(fieldPath.nombre_unidad_medida, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
    required(fieldPath.abreviatura, { message: 'La abreviatura es requerida.' });
    maxLength(fieldPath.abreviatura, 15, { message: 'La abreviatura no puede superar los 15 caracteres.' });
  });

  nombreUnidadError = this.errorService.createFieldTracker(this.unitForm.nombre_unidad_medida, this.backendErrors, 'nombre_unidad_medida');
  abreviaturaError = this.errorService.createFieldTracker(this.unitForm.abreviatura, this.backendErrors, 'abreviatura');

  // La abreviatura se respeta tal cual (mg/L, pH, µS/cm): solo se quitan espacios sobrantes
  private preparePayload(): CreateUnidadMedidaRequest {
    const model = this.unitModel();
    return {
      nombre_unidad_medida: model.nombre_unidad_medida.trim(),
      abreviatura: model.abreviatura.trim().replace(/\s+/g, ' '),
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.unitForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateUnit(payload);
    } else {
      this.createUnit(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.unitForm.nombre_unidad_medida().markAsTouched();
    this.unitForm.abreviatura().markAsTouched();
  }

  private updateUnit(apiRequest: CreateUnidadMedidaRequest): void {
    this.unidadesMedidaService.updateUnidadMedida(this.data?.id_unidad_medida || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Unidad de medida actualizada exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createUnit(apiRequest: CreateUnidadMedidaRequest): void {
    this.unidadesMedidaService.createUnidadMedida(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Unidad de medida creada exitosamente.', 1500);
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
