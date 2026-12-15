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
import { CreateHorarioRequest, HorarioData } from '../../../../shared/interfaces/horarios-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { HorariosService } from '../../../../shared/services/horarios.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-schedule-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
  templateUrl: './schedule-modal-component.html',
  styleUrl: './schedule-modal-component.scss',
})

export class ScheduleModalComponent {
  readonly data: HorarioData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly horariosService = inject(HorariosService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<ScheduleModalComponent>);

  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_horario);
  readonly isSaving = signal<boolean>(false);

  readonly scheduleModel = signal<HorarioData>(
    this.data?.id_horario ? {
      nombre_horario: this.data.nombre_horario || '',
      abreviatura_horario: this.data.abreviatura_horario || '',
      // El backend devuelve HH:MM:SS y el input de hora usa HH:MM
      hora: (this.data.hora || '').slice(0, 5),
      descripcion_horario: this.data.descripcion_horario || '',
      estado: this.data.estado ?? false,
    } : {
      nombre_horario: '',
      abreviatura_horario: '',
      hora: '',
      descripcion_horario: '',
      estado: true,
    }
  );

  readonly scheduleForm = form(this.scheduleModel, (fieldPath) => {
    required(fieldPath.nombre_horario, { message: 'El nombre del horario es requerido.' });
    maxLength(fieldPath.nombre_horario, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
    required(fieldPath.abreviatura_horario, { message: 'La abreviatura es requerida.' });
    maxLength(fieldPath.abreviatura_horario, 10, { message: 'La abreviatura no puede superar los 10 caracteres.' });
    required(fieldPath.hora, { message: 'La hora es requerida.' });
  });

  nombreHorarioError = this.errorService.createFieldTracker(this.scheduleForm.nombre_horario, this.backendErrors, 'nombre_horario');
  abreviaturaError = this.errorService.createFieldTracker(this.scheduleForm.abreviatura_horario, this.backendErrors, 'abreviatura_horario');
  horaError = this.errorService.createFieldTracker(this.scheduleForm.hora, this.backendErrors, 'hora');

  /** La hora en palabras (p. ej. "2:00 p. m., tarde") para no confundir a. m. con p. m. */
  readonly horaLegible = computed(() => {
    const [hh, mm] = (this.scheduleModel().hora || '').split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return '';
    const momento = hh < 6 ? 'madrugada' : hh < 12 ? 'mañana' : hh < 19 ? 'tarde' : 'noche';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'a. m.' : 'p. m.'}, ${momento}`;
  });

    private preparePayload(): CreateHorarioRequest {
    const model = this.scheduleModel();
    return {
      nombre_horario: model.nombre_horario.trim(),
      abreviatura_horario: model.abreviatura_horario.trim().replace(/\s+/g, ' '),
      hora: model.hora,
      descripcion_horario: model.descripcion_horario.trim(),
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.scheduleForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateSchedule(payload);
    } else {
      this.createSchedule(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.scheduleForm.nombre_horario().markAsTouched();
    this.scheduleForm.abreviatura_horario().markAsTouched();
    this.scheduleForm.hora().markAsTouched();
  }

  private updateSchedule(apiRequest: CreateHorarioRequest): void {
    this.horariosService.updateHorario(this.data?.id_horario || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Horario actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createSchedule(apiRequest: CreateHorarioRequest): void {
    this.horariosService.createHorario(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Horario creado exitosamente.', 1500);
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
