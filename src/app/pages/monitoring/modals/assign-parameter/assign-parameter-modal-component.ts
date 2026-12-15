import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField, min, pattern } from '@angular/forms/signals';
import { AsignarParametroRequest } from '../../../../shared/interfaces/puntos-muestreo-interface';
import { FlujoParametro } from '../../../../shared/interfaces/flujo-planta-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { PuntosMuestreoService } from '../../../../shared/services/puntos-muestreo.service';
import { ParametrosService } from '../../../../shared/services/parametros.service';
import { FrecuenciasService } from '../../../../shared/services/frecuencias.service';
import { HorariosService } from '../../../../shared/services/horarios.service';
import { NormasService } from '../../../../shared/services/normas.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';

interface SelectOption {
  id: number;
  nombre: string;
}

export interface AssignParameterModalData {
  id_punto_muestreo: number;
  nombre_punto_muestreo: string;
  /** Parámetro ya asignado que se edita (límite) o al que se añade otro horario. */
  parametro?: FlujoParametro;
  /** Parámetros que ya están en el punto: no se ofrecen al asignar uno nuevo. */
  idsAsignados: number[];
}

interface AssignParameterFormModel {
  id_parametro: number;
  limite_inferior: string;
  limite_superior: string;
  /** '' = sin seleccionar, 'TEC' = técnico-operativo, número = id de la norma. */
  fuente: number | 'TEC' | '';
  id_frecuencia: number;
  id_horarios: number[];
}

// Hasta 8 enteros y 2 decimales (DecimalField max_digits=10, decimal_places=2)
const DECIMAL_REGEX = /^-?\d{1,8}([.,]\d{1,2})?$/;

@Component({
  selector: 'app-assign-parameter-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, FormsModule, MatInputModule, NgTemplateOutlet],
  templateUrl: './assign-parameter-modal-component.html',
  styleUrl: './assign-parameter-modal-component.scss',
})

export class AssignParameterModalComponent {
  readonly data: AssignParameterModalData = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly puntosMuestreoService = inject(PuntosMuestreoService);
  private readonly parametrosService = inject(ParametrosService);
  private readonly frecuenciasService = inject(FrecuenciasService);
  private readonly horariosService = inject(HorariosService);
  private readonly normasService = inject(NormasService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<AssignParameterModalComponent>);

  readonly parametros = signal<SelectOption[]>([]);
  readonly frecuencias = signal<SelectOption[]>([]);
  readonly horarios = signal<SelectOption[]>([]);
  readonly normas = signal<SelectOption[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data.parametro);
  readonly isSaving = signal<boolean>(false);

  readonly assignModel = signal<AssignParameterFormModel>({
    id_parametro: this.data.parametro?.id_parametro ?? 0,
    limite_inferior: this.data.parametro?.limite?.limite_inferior ?? '',
    limite_superior: this.data.parametro?.limite?.limite_superior ?? '',
    fuente: this.data.parametro?.limite ? (this.data.parametro.limite.id_norma ?? 'TEC') : '',
    // Al editar se propone la frecuencia que ya usa el parámetro en este punto
    id_frecuencia: this.data.parametro?.horarios[0]?.id_frecuencia ?? 0,
    id_horarios: [],
  });

  readonly assignForm = form(this.assignModel, (fieldPath) => {
    min(fieldPath.id_parametro, 1, { message: 'El parámetro es requerido.' });
    disabled(fieldPath.id_parametro, () => this.isEditMode());
    pattern(fieldPath.limite_inferior, DECIMAL_REGEX, { message: 'Ingrese un número con hasta 2 decimales.' });
    pattern(fieldPath.limite_superior, DECIMAL_REGEX, { message: 'Ingrese un número con hasta 2 decimales.' });
  });

  parametroError = this.errorService.createFieldTracker(this.assignForm.id_parametro, this.backendErrors, 'id_parametro');
  inferiorError = this.errorService.createFieldTracker(this.assignForm.limite_inferior, this.backendErrors, 'limite_inferior');
  superiorError = this.errorService.createFieldTracker(this.assignForm.limite_superior, this.backendErrors, 'limite_superior');
  fuenteError = this.errorService.createFieldTracker(this.assignForm.fuente, this.backendErrors, 'fuente');
  frecuenciaError = this.errorService.createFieldTracker(this.assignForm.id_frecuencia, this.backendErrors, 'id_frecuencia');
  horarioError = this.errorService.createFieldTracker(this.assignForm.id_horarios, this.backendErrors, 'id_horarios');

  constructor() {
    this.loadParametros();
    this.loadFrecuencias();
    this.loadHorarios();
    this.loadNormas();
  }

  private loadParametros(): void {
    const actual = this.data.parametro;
    if (actual) {
      const abrev = actual.abreviatura ? ` (${actual.abreviatura})` : '';
      this.parametros.set([{ id: actual.id_parametro, nombre: `${actual.nombre_parametro}${abrev}` }]);
      return;
    }
    this.parametrosService.getParametros({ estado: true, ordering: 'nombre_parametro', page_size: 100 }).subscribe({
      next: (response) => {
        const asignados = new Set(this.data.idsAsignados);
        this.parametros.set(response.results
          .filter(p => !asignados.has(p.id_parametro))
          .map(p => ({
            id: p.id_parametro,
            nombre: `${p.nombre_parametro}${p.abreviatura ? ` (${p.abreviatura})` : ''} · ${p.abreviatura_unidad_medida}`,
          })));
      },
      error: () => this.alertService.error('Error al cargar los parámetros.')
    });
  }

  private loadFrecuencias(): void {
    this.frecuenciasService.getFrecuencias({ estado: true, ordering: 'nombre_frecuencia', page_size: 100 }).subscribe({
      next: (response) => this.frecuencias.set(response.results.map(f => ({ id: f.id_frecuencia, nombre: f.nombre_frecuencia }))),
      error: () => this.alertService.error('Error al cargar las frecuencias.')
    });
  }

  private loadHorarios(): void {
    this.horariosService.getHorarios({ estado: true, ordering: 'hora', page_size: 100 }).subscribe({
      next: (response) => {
        // Se ocultan los horarios que el parámetro ya tiene en este punto
        const usados = new Set((this.data.parametro?.horarios ?? []).map(h => h.id_horario));
        this.horarios.set(response.results
          .filter(h => !usados.has(h.id_horario))
          .map(h => ({ id: h.id_horario, nombre: `${h.hora.slice(0, 5)} · ${h.nombre_horario}` })));
      },
      error: () => this.alertService.error('Error al cargar los horarios.')
    });
  }

  private loadNormas(): void {
    this.normasService.getNormas({ estado: true, ordering: 'abreviatura', page_size: 100 }).subscribe({
      next: (response) => {
        const opciones = response.results.map(n => ({ id: n.id_norma, nombre: `${n.abreviatura} – ${n.nombre_norma}` }));
        // Si el límite usa una norma que luego se desactivó, se mantiene visible al editar
        const limite = this.data.parametro?.limite;
        if (limite?.id_norma && !opciones.some(o => o.id === limite.id_norma)) {
          opciones.push({ id: limite.id_norma, nombre: `${limite.fuente_display} (inactiva)` });
        }
        this.normas.set(opciones);
      },
      error: () => this.alertService.error('Error al cargar las normas.')
    });
  }

  clearError(campo: string): void {
    this.errorService.limpiarCampoBackend(this.backendErrors, campo);
  }

  private toNumber(valor: string): number | null {
    const limpio = valor.trim().replace(',', '.');
    return limpio === '' ? null : Number(limpio);
  }

  private preparePayload(): AsignarParametroRequest {
    const model = this.assignModel();
    return {
      id_parametro: model.id_parametro,
      limite_inferior: this.toNumber(model.limite_inferior),
      limite_superior: this.toNumber(model.limite_superior),
      fuente: typeof model.fuente === 'number' ? 'NORMA' : (model.fuente || null),
      id_norma: typeof model.fuente === 'number' ? model.fuente : null,
      // Al editar, la frecuencia viene propuesta: si no se marcan horarios nuevos, no se envía
      id_frecuencia: this.isEditMode() && !model.id_horarios.length ? null : (model.id_frecuencia || null),
      id_horarios: model.id_horarios,
    };
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});

    if (this.assignForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }

    this.puntosMuestreoService.asignarParametro(this.data.id_punto_muestreo, this.preparePayload()).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.dialogRef.close(true);
        this.alertService.success(this.isEditMode() ? 'Parámetro actualizado exitosamente.' : 'Parámetro asignado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => {
        this.isSaving.set(false);
        this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
        if (err.detalles) {
          this.backendErrors.set(err.detalles);
          this.markAllFieldsAsTouched();
        }
      }
    });
  }

  private markAllFieldsAsTouched(): void {
    this.assignForm.id_parametro().markAsTouched();
    this.assignForm.limite_inferior().markAsTouched();
    this.assignForm.limite_superior().markAsTouched();
    this.assignForm.fuente().markAsTouched();
    this.assignForm.id_frecuencia().markAsTouched();
    this.assignForm.id_horarios().markAsTouched();
  }
}
