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
import { CreateTipoParametroRequest, TipoParametroData } from '../../../../shared/interfaces/tipos-parametro-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { TiposParametroService } from '../../../../shared/services/tipos-parametro.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-parameter-type-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
  templateUrl: './parameter-type-modal-component.html',
  styleUrl: './parameter-type-modal-component.scss',
})

export class ParameterTypeModalComponent {
  readonly data: TipoParametroData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly tiposParametroService = inject(TiposParametroService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<ParameterTypeModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_tipo_parametro);
  readonly isSaving = signal<boolean>(false);

  readonly parameterTypeModel = signal<TipoParametroData>(
    this.data?.id_tipo_parametro ? {
      nombre_tipo_parametro: this.data.nombre_tipo_parametro || '',
      estado: this.data.estado ?? false,
    } : {
      nombre_tipo_parametro: '',
      estado: true,
    }
  );

  readonly parameterTypeForm = form(this.parameterTypeModel, (fieldPath) => {
    required(fieldPath.nombre_tipo_parametro, { message: 'El nombre del tipo de parámetro es requerido.' });
    maxLength(fieldPath.nombre_tipo_parametro, 50, { message: 'El nombre no puede superar los 50 caracteres.' });
  });

  nombreTipoParametroError = this.errorService.createFieldTracker(this.parameterTypeForm.nombre_tipo_parametro, this.backendErrors, 'nombre_tipo_parametro');

  private preparePayload(): CreateTipoParametroRequest {
    return {
      nombre_tipo_parametro: this.parameterTypeModel().nombre_tipo_parametro.trim(),
      estado: this.parameterTypeModel().estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.parameterTypeForm().invalid()) {
      this.parameterTypeForm.nombre_tipo_parametro().markAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateParameterType(payload);
    } else {
      this.createParameterType(payload);
    }
  }

  private updateParameterType(apiRequest: CreateTipoParametroRequest): void {
    this.tiposParametroService.updateTipoParametro(this.data?.id_tipo_parametro || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Tipo de parámetro actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createParameterType(apiRequest: CreateTipoParametroRequest): void {
    this.tiposParametroService.createTipoParametro(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Tipo de parámetro creado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private handleSaveError(err: AppHttpError): void {
    this.isSaving.set(false);
    this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
    if (err.detalles) {
      this.backendErrors.set(err.detalles);
      this.parameterTypeForm.nombre_tipo_parametro().markAsTouched();
    }
  }
}
