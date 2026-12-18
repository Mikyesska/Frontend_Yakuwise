import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Cumplimiento } from '../../../shared/interfaces/cumplimiento-interface';
import { AppHttpError } from '../../../shared/interfaces/error-interface';
import { TendenciasService } from '../../../shared/services/tendencias.service';
import { fechaIso } from '../../../shared/utils/grafico';

// Igual que en el servidor: más días no se leen en pantalla
const DIAS_MAXIMO = 366;
/** Cumplimiento esperado de una planta: por debajo, se pide atención. */
const META_CUMPLIMIENTO = 95;
const MINIMO_ACEPTABLE = 80;

type Periodo = '7' | '30' | '90' | 'personalizado';

function haceDias(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  return fechaIso(fecha);
}

/** Vista consolidada para Gerencia (HU13): cumplimiento de todos sus proyectos. */
@Component({
  selector: 'app-cumplimiento-component',
  imports: [DatePipe, DecimalPipe, RouterLink, MatButtonToggleModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './cumplimiento-component.html',
  styleUrls: ['../reporte/reporte-component.scss', './cumplimiento-component.scss'],
})
export class CumplimientoComponent {
  private readonly tendenciasService = inject(TendenciasService);
  private readonly router = inject(Router);
  private carga?: Subscription;

  readonly hoy = fechaIso(new Date());
  readonly periodo = signal<Periodo>('30');
  readonly desde = signal<string>(haceDias(29));
  readonly hasta = signal<string>(this.hoy);
  readonly cumplimiento = signal<Cumplimiento | null>(null);
  readonly cargando = signal<boolean>(false);
  readonly error = signal<string>('');

  readonly errorFechas = computed(() => {
    const desde = this.desde();
    const hasta = this.hasta();
    if (!desde || !hasta) return 'Elija las dos fechas.';
    if (desde > hasta) return 'La fecha inicial no puede ser posterior a la final.';
    const dias = (new Date(hasta).getTime() - new Date(desde).getTime()) / 86_400_000 + 1;
    return dias > DIAS_MAXIMO ? `Elija un periodo de hasta ${DIAS_MAXIMO} días.` : '';
  });

  constructor() {
    this.cargar();
  }

  elegirPeriodo(periodo: Periodo): void {
    this.periodo.set(periodo);
    if (periodo !== 'personalizado') {
      this.desde.set(haceDias(Number(periodo) - 1));
      this.hasta.set(this.hoy);
      this.cargar();
    }
  }

  elegirFecha(campo: 'desde' | 'hasta', valor: string): void {
    this[campo].set(valor);
    this.cargar();
  }

  cargar(): void {
    if (this.errorFechas()) return;
    this.carga?.unsubscribe();
    this.cargando.set(true);
    this.error.set('');
    this.carga = this.tendenciasService.getCumplimiento(this.desde(), this.hasta()).subscribe({
      next: (datos) => {
        this.cumplimiento.set(datos);
        this.cargando.set(false);
      },
      error: (err: AppHttpError) => {
        this.error.set(err.mensajeGeneral || 'No se pudo cargar el cumplimiento.');
        this.cargando.set(false);
      },
    });
  }

  /** Abre los gráficos de la planta en Reportes, con el mismo periodo. */
  verTendencias(idPlanta: number): void {
    this.router.navigate(['/api/monitoreo/reportes'], {
      queryParams: { planta: idPlanta, desde: this.desde(), hasta: this.hasta() },
    });
  }

  /** bueno, regular o bajo según la meta; sin-datos si no se evaluó nada. */
  nivel(porcentaje: number | null): string {
    if (porcentaje === null) return 'sin-datos';
    if (porcentaje >= META_CUMPLIMIENTO) return 'bueno';
    return porcentaje >= MINIMO_ACEPTABLE ? 'regular' : 'bajo';
  }
}
