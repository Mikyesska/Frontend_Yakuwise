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
import { form, FormField, min, required } from '@angular/forms/signals';
import { CreateProyectoRequest, ProyectoData } from '../../../../shared/interfaces/proyectos-interface';
import { CustomerData } from '../../../../shared/interfaces/cliente-interface';
import { FormErrorService } from '../../../../shared/services/form-error.service';
import { IconService } from '../../../../shared/services/icon.service';
import { ClienteService } from '../../../../shared/services/cliente.service';
import { ProyectosService } from '../../../../shared/services/proyectos.service';
import { AlertService } from '../../../../shared';
import { AuthService } from '../../../../core/services/auth.service';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlfanumericoDirective } from '../../../../shared/directives/alfanumerico-directive';

@Component({
  selector: 'app-project-modal-component',
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatFormFieldModule, MatTooltipModule, MatSelectModule, FormField, FormsModule, MatSlideToggleModule, MatInputModule, AlfanumericoDirective],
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
  /** Las fotos son un servicio adicional: solo el superadmin las activa. */
  readonly esSuperusuario = inject(AuthService).esSuperusuario();

  readonly customers = signal<CustomerData[]>([]);
  readonly backendErrors = signal<Record<string, string[]>>({});
  readonly errorIconPath = computed(() => this.iconService.getIconPath('error')());
  readonly isEditMode = signal<boolean>(!!this.data?.id_proyecto);
  readonly isSaving = signal<boolean>(false);

  readonly projectModel = signal<ProyectoData>(
    this.data?.id_proyecto ? {
      nombre_proyecto: this.data.nombre_proyecto || '',
      estado: this.data.estado ?? false,
      id_cliente: this.data.id_cliente,
      fotos_actividades: this.data.fotos_actividades ?? false,
      fotos_mediciones: this.data.fotos_mediciones ?? false,
    } : {
      nombre_proyecto: '',
      estado: true,
      id_cliente: 0,
      fotos_actividades: false,
      fotos_mediciones: false,
    }
  );

  readonly projectForm = form(this.projectModel, (fieldPath) => {
    required(fieldPath.nombre_proyecto, { message: 'El nombre del proyecto es requerido.' });
    min(fieldPath.id_cliente, 1, { message: 'El cliente es requerido.' });
  });

  nombreProyectoError = this.errorService.createFieldTracker(this.projectForm.nombre_proyecto, this.backendErrors, 'nombre_proyecto');

  constructor() {
    this.loadCustomers();
  }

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
        console.error('Error al cargar clientes', error);
      }
    });
  }

  private preparePayload(): CreateProyectoRequest {
    return {
      nombre_proyecto: this.projectModel().nombre_proyecto.trim().toUpperCase(),
      estado: this.projectModel().estado,
      id_cliente: this.projectModel().id_cliente,
      ...(this.esSuperusuario && {
        fotos_actividades: !!this.projectModel().fotos_actividades,
        fotos_mediciones: !!this.projectModel().fotos_mediciones,
      }),
    };
  }

  onSave(event: Event): void {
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
    this.projectForm.estado().markAsTouched();
  }

  private updateProject(apiRequest: CreateProyectoRequest): void {
    this.proyectosService.updateProyecto(this.data?.id_proyecto || 0, apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Proyecto actualizado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private createProject(apiRequest: CreateProyectoRequest): void {
    this.proyectosService.createProyecto(apiRequest).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.dialogRef.close(response);
        this.alertService.success('Proyecto creado exitosamente.', 1500);
      },
      error: (err: AppHttpError) => this.handleSaveError(err)
    });
  }

  private handleSaveError(err: AppHttpError): void {
    this.isSaving.set(false);
    this.alertService.error(err.mensajeGeneral || 'Ocurrió un error al procesar los datos.');
  }
}
