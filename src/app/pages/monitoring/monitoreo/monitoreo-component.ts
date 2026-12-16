import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { AppHttpError } from '../../../shared/interfaces/error-interface';
import { PlantaResponse } from '../../../shared/interfaces/plantas-interface';
import { PlantasService } from '../../../shared/services/plantas.service';
import { HistorialMonitoreoComponent } from './historial/historial-monitoreo-component';
import { RegistroDiaComponent } from './registro-dia/registro-dia-component';

const CLAVE_PLANTA = 'monitoreo_planta';

@Component({
  selector: 'app-monitoreo-component',
  imports: [RouterLink, MatButtonToggleModule, MatFormFieldModule, MatIconModule, MatProgressSpinnerModule, MatSelectModule, RegistroDiaComponent, HistorialMonitoreoComponent],
  templateUrl: './monitoreo-component.html',
  styleUrl: './monitoreo-component.scss',
})

export class MonitoreoComponent {
  private readonly plantasService = inject(PlantasService);

  readonly plantas = signal<PlantaResponse[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly selectedPlanta = signal<number | null>(null);
  readonly vista = signal<'registro' | 'historial'>('registro');

  constructor() {
    this.loadPlantas();
  }

  loadPlantas(): void {
    this.isLoading.set(true);
    this.loadError.set('');
    this.plantasService.getPlantas({ estado: true, ordering: 'nombre_planta', page_size: 100 }).subscribe({
      next: (response) => {
        this.plantas.set(response.results);
        // El operador suele trabajar siempre en la misma planta: se recuerda la última
        const ultima = Number(localStorage.getItem(CLAVE_PLANTA));
        const planta = response.results.find(p => p.id_planta === ultima) ?? response.results[0];
        this.selectedPlanta.set(planta?.id_planta ?? null);
        this.isLoading.set(false);
      },
      error: (err: AppHttpError) => {
        this.loadError.set(err.mensajeGeneral || 'Error al cargar las plantas.');
        this.isLoading.set(false);
      }
    });
  }

  selectPlanta(id: number): void {
    this.selectedPlanta.set(id);
    localStorage.setItem(CLAVE_PLANTA, String(id));
  }
}
