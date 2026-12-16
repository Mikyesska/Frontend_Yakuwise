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
import { CreateParametroRequest, ParametroData } from '../../../../shared/interfaces/parametros-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { ParametrosService } from '../../../../shared/services/parametros.service';
import { UnidadesMedidaService } from '../../../../shared/services/unidades-medida.service';
import { TiposParametroService } from '../../../../shared/services/tipos-parametro.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';

interface SelectOption {
  id: number;
  nombre: string;
}

// El formulario trabaja con la abreviatura como texto; se convierte a null al guardar si queda vacía
interface ParameterFormModel {
  nombre_parametro: string;
  abreviatura: string;
  id_unidad_medida: number;
  id_tipo_parametro: number;
  valor_minimo: string;
  valor_maximo: string;
  estado: boolean;
}

// Hasta 10 enteros y 4 decimales (DecimalField max_digits=14, decimal_places=4)
const DECIMAL_REGEX = /^-?\d{1,10}(\.\d{1,4})?$/;

@Component({
  selector: 'app-parameter-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule],
  templateUrl: './parameter-modal-component.html',
  styleUrl: './parameter-modal-component.scss',
})

export class ParameterModalComponent {
  readonly data: ParametroData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly parametrosService = inject(ParametrosService);
  private readonly unidadesMedidaService = inject(UnidadesMedidaService);
  private readonly tiposParametroService = inject(TiposParametroService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<ParameterModalComponent>);

  readonly unidadesMedida = signal<SelectOption[]>([]);
  readonly tiposParametro = signal<SelectOption[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_parametro);
  readonly isSaving = signal<boolean>(false);

  readonly parameterModel = signal<ParameterFormModel>(
    this.data?.id_parametro ? {
      nombre_parametro: this.data.nombre_parametro || '',
      abreviatura: this.data.abreviatura || '',
      id_unidad_medida: this.data.id_unidad_medida,
      id_tipo_parametro: this.data.id_tipo_parametro,
      valor_minimo: this.toText(this.data.valor_minimo),
      valor_maximo: this.toText(this.data.valor_maximo),
      estado: this.data.estado ?? false,
    } : {
      nombre_parametro: '',
      abreviatura: '',
      id_unidad_medida: 0,
      id_tipo_parametro: 0,
      valor_minimo: '',
      valor_maximo: '',
      estado: true,
    }
  );

  readonly parameterForm = form(this.parameterModel, (fieldPath) => {
    required(fieldPath.nombre_parametro, { message: 'El nombre del parámetro es requerido.' });
    maxLength(fieldPath.nombre_parametro, 100, { message: 'El nombre no puede superar los 100 caracteres.' });
    maxLength(fieldPath.abreviatura, 20, { message: 'La abreviatura no puede superar los 20 caracteres.' });
    pattern(fieldPath.valor_minimo, DECIMAL_REGEX, { message: 'Ingrese un número con punto decimal y hasta 4 decimales.' });
    pattern(fieldPath.valor_maximo, DECIMAL_REGEX, { message: 'Ingrese un número con punto decimal y hasta 4 decimales.' });
    min(fieldPath.id_tipo_parametro, 1, { message: 'El tipo de parámetro es requerido.' });
    min(fieldPath.id_unidad_medida, 1, { message: 'La unidad de medida es requerida.' });
  });

  nombreParametroError = this.errorService.createFieldTracker(this.parameterForm.nombre_parametro, this.backendErrors, 'nombre_parametro');
  abreviaturaError = this.errorService.createFieldTracker(this.parameterForm.abreviatura, this.backendErrors, 'abreviatura');

  minimoError = this.errorService.createFieldTracker(this.parameterForm.valor_minimo, this.backendErrors, 'valor_minimo');
  maximoError = this.errorService.createFieldTracker(this.parameterForm.valor_maximo, this.backendErrors, 'valor_maximo');

  constructor() {
    this.loadTiposParametro();
    this.loadUnidadesMedida();
  }

  /** El servidor devuelve "14.0000": se muestra "14". */
  private toText(valor: string | null | undefined): string {
    return valor === null || valor === undefined ? '' : String(Number(valor));
  }

  // Solo se ofrecen opciones activas; al editar se añade la opción actual aunque esté inactiva
  private withCurrentOption(options: SelectOption[], currentId?: number, currentName?: string): SelectOption[] {
    if (currentId && currentName && !options.some(o => o.id === currentId)) {
      return [{ id: currentId, nombre: currentName }, ...options];
    }
    return options;
  }

  private unitLabel(nombre?: string, abreviatura?: string): string | undefined {
    if (!nombre) return undefined;
    return abreviatura ? `${nombre} (${abreviatura})` : nombre;
  }

  private loadTiposParametro(): void {
    this.tiposParametroService.getTiposParametro({ estado: true, ordering: 'nombre_tipo_parametro', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(t => ({ id: t.id_tipo_parametro, nombre: t.nombre_tipo_parametro }));
        this.tiposParametro.set(this.withCurrentOption(options, this.data?.id_tipo_parametro, this.data?.nombre_tipo_parametro));
      },
      error: () => this.alertService.error('Error al cargar los tipos de parámetro.')
    });
  }

  private loadUnidadesMedida(): void {
    this.unidadesMedidaService.getUnidadesMedida({ estado: true, ordering: 'nombre_unidad_medida', page_size: 100 }).subscribe({
      next: (response) => {
        const options = response.results.map(u => ({ id: u.id_unidad_medida, nombre: this.unitLabel(u.nombre_unidad_medida, u.abreviatura)! }));
        const currentLabel = this.unitLabel(this.data?.nombre_unidad_medida, this.data?.abreviatura_unidad_medida);
        this.unidadesMedida.set(this.withCurrentOption(options, this.data?.id_unidad_medida, currentLabel));
      },
      error: () => this.alertService.error('Error al cargar las unidades de medida.')
    });
  }

  // La abreviatura se respeta tal cual (Cl-, SO4-2, AyG): solo se quitan espacios sobrantes
  private preparePayload(): CreateParametroRequest {
    const model = this.parameterModel();
    const abreviatura = model.abreviatura.trim().replace(/\s+/g, ' ');
    return {
      nombre_parametro: model.nombre_parametro.trim().replace(/\s+/g, ' '),
      abreviatura: abreviatura || null,
      id_unidad_medida: model.id_unidad_medida,
      id_tipo_parametro: model.id_tipo_parametro,
      valor_minimo: model.valor_minimo.trim() || null,
      valor_maximo: model.valor_maximo.trim() || null,
      estado: model.estado,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.parameterForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateParameter(payload);
    } else {
      this.createParameter(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.parameterForm.nombre_parametro().markAsTouched();
    this.parameterForm.abreviatura().markAsTouched();
    this.parameterForm.valor_minimo().markAsTouched();
    this.parameterForm.valor_maximo().markAsTouched();
    this.parameterForm.id_tipo_parametro().markAsTouched();
    this.parameterForm.id_unidad_medida().markAsTouched();
  }

  private updateParameter(apiRequest: CreateParametroRequest): void {
    this.parametrosService.updateParametro(this.data?.id_parametro || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Parámetro actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createParameter(apiRequest: CreateParametroRequest): void {
    this.parametrosService.createParametro(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Parámetro creado exitosamente.', 1500);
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
