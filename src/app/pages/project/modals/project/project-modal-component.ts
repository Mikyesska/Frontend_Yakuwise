import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormField, MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { form, FormField, min, required } from '@angular/forms/signals';
import { MatSelectModule } from '@angular/material/select';
import { ProyectoData, CreateProyectoRequest } from '../../../../shared/interfaces/proyectos-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { FormsModule } from '@angular/forms';
import { IconService } from '../../../../shared/services/icon.service';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatInputModule } from '@angular/material/input';
import { ClienteService } from '../../../../shared/services/cliente.service';
import { CustomerData } from '../../../../shared/interfaces/cliente-interface';
import { ProyectosService } from '../../../../shared/services/proyectos.service';
import { AlertService } from '../../../../shared';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { LetrasDirective } from '../../../../shared/directives/letras-directive';

@Component({
  selector: 'app-project-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, MatFormField, FormsModule, MatSlideToggleModule, MatInputModule, LetrasDirective],
  templateUrl: './project-modal-component.html',
  styleUrl: './project-modal-component.scss',
})
export class ProjectModalComponent {
  readonly data: ProyectoData | undefined = inject(MAT_DIALOG_DATA);
  public errorService = inject(FormErrorService);
  private readonly iconService = inject(IconService);
  private readonly customerService = inject(ClienteService);
  private readonly proyectosService = inject(ProyectosService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<ProjectModalComponent>);

  readonly customers = signal<CustomerData[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly isActive = signal<boolean>(false);
  readonly statusText = computed(() => this.isActive() ? 'Activo' : 'Inactivo');

  readonly projectModel = signal<ProyectoData>(
    this.data?.id_proyecto ? {
      id_proyecto: this.data.id_proyecto,
      nombre_proyecto: this.data.nombre_proyecto || '',
      estado: this.data.estado ?? false,
      id_cliente: this.data.id_cliente || this.data.clientes?.[0]?.id_cliente || 0,
      clientes: this.data.clientes || [],
    } : {
      id_proyecto: undefined,
      nombre_proyecto: '',
      estado: false,
      id_cliente: 0,
      clientes: [],
    }
  );

  constructor() {
    if (this.data?.id_proyecto) {
      this.isEditMode.set(true);
    }
    this.isActive.set(this.projectModel().estado);
    this.loadCustomers();
  }

  readonly projectForm = form(this.projectModel, (fieldPath) => {
    required(fieldPath.nombre_proyecto, { message: 'El nombre del proyecto es requerido.' });
    min(fieldPath.id_cliente, 1, { message: 'El cliente es requerido.' });
  });

  nombreProyectoError = this.errorService.createFieldTracker(this.projectForm.nombre_proyecto, this.backendErrors, 'nombre_proyecto');

  loadCustomers(): void {
    this.customerService.getCustomers({ page: 1, page_size: 100 }).subscribe({
      next: (response) => {
        const mappedCustomers = response.results?.map(customer => ({
          id: customer.id_cliente,
          nombre_cliente: customer.nombre_cliente,
          ruc_cliente: customer.ruc_cliente,
          email: customer.email,
          telefono: customer.telefono,
          direccion: customer.direccion || '',
          estado: customer.estado ? 'Activo' : 'Inactivo',
        })) || [];
        this.customers.set(mappedCustomers);
      },
      error: (error) => {
        console.log('Error al cargar clientes', error);
      }
    });
  }

  private preparePayload(): CreateProyectoRequest {
    return {
      nombre_proyecto: this.projectModel().nombre_proyecto.trim().toUpperCase(),
      estado: this.isActive(),
      id_cliente: this.projectModel().id_cliente,
    }
  };

  onSave(event: Event) {
    event.preventDefault();
    this.isSaving.set(true);
    this.backendErrors.set({});
    if (this.projectForm().invalid()) {
      this.markAllFieldsAsTouched();
      this.isSaving.set(false);
      return;
    }
    const payload = this.preparePayload();

    if (this.isEditMode()) {
      this.updateProject(payload);
    } else {
      this.createProject(payload);
    }
  }

  private markAllFieldsAsTouched(): void {
    this.projectForm.nombre_proyecto().markAsTouched();
    this.projectForm.id_cliente().markAsTouched();
  }

  private updateProject(apiRequest: CreateProyectoRequest): void {
    this.proyectosService.updateProyecto(this.data?.id_proyecto || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Proyecto actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => {
        this.isSaving.set(false);
        this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
      }
    });
  }

  private createProject(apiRequest: CreateProyectoRequest): void {
    this.proyectosService.createProyecto(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Proyecto creado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => {
        this.isSaving.set(false);
        this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
      }
    });
  }
}
