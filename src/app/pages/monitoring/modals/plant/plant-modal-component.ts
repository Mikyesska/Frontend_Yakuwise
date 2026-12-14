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
import { form, FormField, maxLength, min, pattern, required } from '@angular/forms/signals';
import { CreatePlantaRequest, PlantaData } from '../../../../shared/interfaces/plantas-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { PlantasService } from '../../../../shared/services/plantas.service';
import { TiposPlantaService } from '../../../../shared/services/tipos-planta.service';
import { ProyectosService } from '../../../../shared/services/proyectos.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

interface SelectOption {
  id: number;
  nombre: string;
}

@Component({
  selector: 'app-plant-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
  templateUrl: './plant-modal-component.html',
  styleUrl: './plant-modal-component.scss',
})

export class PlantModalComponent {
  readonly data: PlantaData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly plantasService = inject(PlantasService);
  private readonly tiposPlantaService = inject(TiposPlantaService);
  private readonly proyectosService = inject(ProyectosService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<PlantModalComponent>);

  readonly tiposPlanta = signal<SelectOption[]>([]);
  readonly proyectos = signal<SelectOption[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_planta);
  readonly isSaving = signal<boolean>(false);

  readonly plantModel = signal<PlantaData>(
    this.data?.id_planta ? {
      nombre_planta: this.data.nombre_planta || '',
      abreviatura_planta: this.data.abreviatura_planta || '',
      descripcion: this.data.descripcion || '',
      estado: this.data.estado ?? false,
      tipo_planta: this.data.tipo_planta,
      proyecto: this.data.proyecto,
    } : {
      nombre_planta: '',
      abreviatura_planta: '',
      descripcion: '',
      estado: true,
      tipo_planta: 0,
      proyecto: 0,
    }
  );

  readonly plantForm = form(this.plantModel, (fieldPath) => {
    required(fieldPath.nombre_planta, { message: 'El nombre de la planta es requerido.' });
    maxLength(fieldPath.nombre_planta, 300, { message: 'El nombre no puede superar los 300 caracteres.' });
    required(fieldPath.abreviatura_planta, { message: 'La abreviatura es requerida.' });
    maxLength(fieldPath.abreviatura_planta, 20, { message: 'La abreviatura no puede superar los 20 caracteres.' });
    pattern(fieldPath.abreviatura_planta, /^[A-Za-z0-9-]*$/, { message: 'La abreviatura solo admite letras, números y guiones.' });
    min(fieldPath.tipo_planta, 1, { message: 'El tipo de planta es requerido.' });
    min(fieldPath.proyecto, 1, { message: 'El proyecto es requerido.' });
  });

  nombrePlantaError = this.errorService.createFieldTracker(this.plantForm.nombre_planta, this.backendErrors, 'nombre_planta');
  abreviaturaError = this.errorService.createFieldTracker(this.plantForm.abreviatura_planta, this.backendErrors, 'abreviatura_planta');

  constructor() {
    this.loadTiposPlanta();
    this.loadProyectos();
  }

  // Solo se ofrecen opciones activas; al editar se añade la opción actual aunque esté inactiva
  private withCurrentOption(options: SelectOption[], currentId?: number, currentName?: string): SelectOption[] {
    if (currentId && currentName && !options.some(o => o.id === currentId)) {
      return [{ id: currentId, nombre: currentName }, ...options];
    }
    return options;
  }

  private loadTiposPlanta(): void {
    this.tiposPlantaService.getTiposPlanta({ estado: true, ordering: 'nombre_tipo_planta', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(t => ({ id: t.id_tipo_planta, nombre: t.nombre_tipo_planta }));
        this.tiposPlanta.set(this.withCurrentOption(options, this.data?.tipo_planta, this.data?.nombre_tipo_planta));
      },
      error: () => this.alertService.error('Error al cargar los tipos de planta.')
    });
  }

  private loadProyectos(): void {
    this.proyectosService.getProyectos({ estado: true, ordering: 'nombre_proyecto', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(p => ({ id: p.id_proyecto, nombre: p.nombre_proyecto }));
        this.proyectos.set(this.withCurrentOption(options, this.data?.proyecto, this.data?.nombre_proyecto));
      },
      error: () => this.alertService.error('Error al cargar los proyectos.')
    });
  }

  private preparePayload(): CreatePlantaRequest {
    const model = this.plantModel();
    return {
      nombre_planta: model.nombre_planta.trim(),
      abreviatura_planta: model.abreviatura_planta.trim().toUpperCase(),
      descripcion: model.descripcion.trim(),
      estado: model.estado,
      tipo_planta: model.tipo_planta,
      proyecto: model.proyecto,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.plantForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updatePlant(payload);
    } else {
      this.createPlant(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.plantForm.nombre_planta().markAsTouched();
    this.plantForm.abreviatura_planta().markAsTouched();
    this.plantForm.tipo_planta().markAsTouched();
    this.plantForm.proyecto().markAsTouched();
  }

  private updatePlant(apiRequest: CreatePlantaRequest): void {
    this.plantasService.updatePlanta(this.data?.id_planta || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Planta actualizada exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createPlant(apiRequest: CreatePlantaRequest): void {
    this.plantasService.createPlanta(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Planta creada exitosamente.', 1500);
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
