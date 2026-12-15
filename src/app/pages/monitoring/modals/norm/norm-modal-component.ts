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
import { CreateNormaRequest, NormaData } from '../../../../shared/interfaces/normas-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { NormasService } from '../../../../shared/services/normas.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';

@Component({
  selector: 'app-norm-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule],
  templateUrl: './norm-modal-component.html',
  styleUrl: './norm-modal-component.scss',
})

export class NormModalComponent {
  readonly data: NormaData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly normasService = inject(NormasService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<NormModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_norma);
  readonly isSaving = signal<boolean>(false);

  readonly normModel = signal<NormaData>(
    this.data?.id_norma ? {
      nombre_norma: this.data.nombre_norma || '',
      abreviatura: this.data.abreviatura || '',
      descripcion: this.data.descripcion || '',
      estado: this.data.estado ?? false,
    } : {
      nombre_norma: '',
      abreviatura: '',
      descripcion: '',
      estado: true,
    }
  );

  readonly normForm = form(this.normModel, (fieldPath) => {
    required(fieldPath.nombre_norma, { message: 'El nombre de la norma es requerido.' });
    maxLength(fieldPath.nombre_norma, 150, { message: 'El nombre no puede superar los 150 caracteres.' });
    required(fieldPath.abreviatura, { message: 'La abreviatura es requerida.' });
    maxLength(fieldPath.abreviatura, 20, { message: 'La abreviatura no puede superar los 20 caracteres.' });
  });

  nombreNormaError = this.errorService.createFieldTracker(this.normForm.nombre_norma, this.backendErrors, 'nombre_norma');
  abreviaturaError = this.errorService.createFieldTracker(this.normForm.abreviatura, this.backendErrors, 'abreviatura');

  private preparePayload(): CreateNormaRequest {
    const model = this.normModel();
    return {
      nombre_norma: model.nombre_norma.trim().replace(/\s+/g, ' '),
      abreviatura: model.abreviatura.trim().replace(/\s+/g, ' '),
      descripcion: model.descripcion.trim(),
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.normForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateNorm(payload);
    } else {
      this.createNorm(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.normForm.nombre_norma().markAsTouched();
    this.normForm.abreviatura().markAsTouched();
  }

  private updateNorm(apiRequest: CreateNormaRequest): void {
    this.normasService.updateNorma(this.data?.id_norma || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Norma actualizada exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createNorm(apiRequest: CreateNormaRequest): void {
    this.normasService.createNorma(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Norma creada exitosamente.', 1500);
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
