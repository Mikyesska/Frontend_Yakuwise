import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Observable } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AnormalidadResponse } from '../../../../shared/interfaces/anormalidades-interface';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { AlertService } from '../../../../shared/services/alert.service';
import { AnormalidadesService } from '../../../../shared/services/anormalidades.service';
import { NotificacionesService } from '../../../../shared/services/notificaciones.service';
import { formatRango } from '../../../../shared/utils/medicion';

/** Fecha local con el formato de los campos datetime-local. */
function ahoraLocal(): string {
  const ahora = new Date();
  return new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

/** Detalle de una anormalidad: la medición, su seguimiento y el registro de acciones. */
@Component({
  selector: 'app-abnormality-modal-component',
  imports: [DatePipe, MatDialogModule, MatButtonModule, MatCheckboxModule, MatIconModule, MatProgressSpinnerModule, MatTooltipModule],
  templateUrl: './abnormality-modal-component.html',
  styleUrl: './abnormality-modal-component.scss',
})

export class AbnormalityModalComponent {
  private readonly id: number = inject(MAT_DIALOG_DATA);
  private readonly anormalidadesService = inject(AnormalidadesService);
  private readonly notificacionesService = inject(NotificacionesService);
  private readonly alertService = inject(AlertService);

  readonly anormalidad = signal<AnormalidadResponse | null>(null);
  readonly loadError = signal<string>('');
  readonly isSaving = signal<boolean>(false);
  readonly errorServidor = signal<string>('');

  readonly maxFecha = ahoraLocal();
  readonly descripcion = signal<string>('');
  /** Vacía = ahora. */
  readonly fecha = signal<string>('');
  readonly cerrar = signal<boolean>(false);
  readonly reabriendo = signal<boolean>(false);
  readonly motivo = signal<string>('');
  readonly intentado = signal<boolean>(false);

  readonly formatRango = formatRango;
  readonly errorDescripcion = computed(() => this.intentado() && !this.descripcion().trim() ? 'Describa la acción realizada.' : '');
  readonly errorMotivo = computed(() => this.intentado() && !this.motivo().trim() ? 'Indique por qué la reabre.' : '');

  constructor() {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.anormalidadesService.getAnormalidad(this.id).subscribe({
      next: (anormalidad) => {
        this.anormalidad.set(anormalidad);
        this.notificacionesService.leer(this.id);
      },
      error: (err: AppHttpError) => {
        if (err.status === 404) {
          this.loadError.set('Esta anormalidad ya no existe: la medición se corrigió y quedó dentro del límite.');
        } else if (err.status === 403) {
          this.loadError.set('Tu rol no tiene acceso a las anormalidades.');
        } else {
          this.loadError.set(err.mensajeGeneral || 'No se pudo cargar la anormalidad.');
        }
      }
    });
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.intentado.set(true);
    if (this.errorDescripcion()) return;
    const fecha = this.fecha() ? new Date(this.fecha()).toISOString() : undefined;
    this.enviarAccion(this.descripcion().trim(), this.cerrar(), fecha);
  }

  /** Ya hay acciones registradas: basta con darla por resuelta. */
  marcarResuelta(): void {
    this.enviarAccion('Marcada como resuelta.', true);
  }

  onReabrir(event: Event): void {
    event.preventDefault();
    this.intentado.set(true);
    if (this.errorMotivo()) return;
    this.enviar(this.anormalidadesService.reabrir(this.id, this.motivo().trim()), 'Anormalidad reabierta.');
  }

  private enviarAccion(descripcion: string, cerrar: boolean, fecha?: string): void {
    this.enviar(
      this.anormalidadesService.registrarAccion(this.id, { descripcion, fecha, cerrar }),
      cerrar ? 'Anormalidad cerrada.' : 'Acción correctiva registrada.',
    );
  }

  private enviar(peticion: Observable<AnormalidadResponse>, mensaje: string): void {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    this.errorServidor.set('');
    peticion.subscribe({
      next: (anormalidad) => {
        this.anormalidad.set(anormalidad);
        this.isSaving.set(false);
        this.descripcion.set('');
        this.fecha.set('');
        this.cerrar.set(false);
        this.motivo.set('');
        this.reabriendo.set(false);
        this.intentado.set(false);
        this.notificacionesService.refrescar();
        this.alertService.success(mensaje, 2500);
      },
      error: (err: AppHttpError) => {
        this.isSaving.set(false);
        this.errorServidor.set(err.mensajeCompleto || 'No se pudo guardar. Intente de nuevo.');
        // Otra persona la cerró o reabrió mientras tanto: se muestra cómo quedó
        if (err.status === 409) this.load();
      }
    });
  }
}
