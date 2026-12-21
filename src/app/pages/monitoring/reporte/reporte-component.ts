import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { AppHttpError } from '../../../shared/interfaces/error-interface';
import { PlantaResponse } from '../../../shared/interfaces/plantas-interface';
import { SerieTendencia, Tendencias } from '../../../shared/interfaces/tendencias-interface';
import { PlantasService } from '../../../shared/services/plantas.service';
import { TendenciasService } from '../../../shared/services/tendencias.service';
import { fechaIso } from '../../../shared/utils/grafico';
import { formatRango } from '../../../shared/utils/medicion';
import { TrendChartComponent } from './trend-chart/trend-chart-component';

const CLAVE_PLANTA = 'reportes_planta';
// Igual que en el servidor: más días no se leen en pantalla
const DIAS_MAXIMO = 366;

type Periodo = '7' | '30' | '90' | 'personalizado';

/**
 * Color de cada tarjeta. "fondo" tiñe la tarjeta, la cabecera y el borde; "linea" dibuja el
 * gráfico y el ícono, y tiene contraste de 3:1 o más sobre su fondo. Solo el mostaza de claro
 * los separa: el vivo se lee poco como línea sobre blanco.
 * Sin verde (zona permitida) ni rojo puro (fuera de límite): el cereza es más profundo en claro
 * y más rosado en oscuro para no confundirse con ese rojo. Además, "fuera de límite" se dibuja
 * como triángulo, así se distingue por la forma y no solo por el color.
 */
interface ColorTarjeta {
  fondo: string;
  linea: string;
}

const tono = (fondo: string, linea = fondo): ColorTarjeta => ({ fondo, linea });

// Orden: mostaza, azul, cereza, petróleo, ciruela, índigo
const COLORES_PARAMETRO: ColorTarjeta[] = [
  tono('#e0a800', '#b88a00'), tono('#1f6fbf'), tono('#8a1538'), tono('#00838a'), tono('#9c3f8f'), tono('#4b4fc4'),
];
const COLORES_PARAMETRO_OSCURO: ColorTarjeta[] = [
  tono('#f0c419'), tono('#5aa9f5'), tono('#ff9ec4'), tono('#2fc9cf'), tono('#c58be6'), tono('#8f8ff7'),
];
const CLAVE_TEMA = 'reportes_tema';

type Tema = 'claro' | 'oscuro';

function haceDias(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - dias);
  return fechaIso(fecha);
}

@Component({
  selector: 'app-reporte-component',
  imports: [DatePipe, RouterLink, MatButtonModule, MatButtonToggleModule, MatFormFieldModule, MatIconModule, MatProgressSpinnerModule, MatSelectModule, TrendChartComponent],
  templateUrl: './reporte-component.html',
  styleUrl: './reporte-component.scss',
})

export class ReporteComponent {
  private readonly plantasService = inject(PlantasService);
  private readonly tendenciasService = inject(TendenciasService);
  /** ?planta=&desde=&hasta= al llegar desde Cumplimiento. */
  private readonly consulta = inject(ActivatedRoute).snapshot.queryParamMap;
  private carga?: Subscription;

  readonly hoy = fechaIso(new Date());
  readonly plantas = signal<PlantaResponse[]>([]);
  readonly plantasCargadas = signal<boolean>(false);
  readonly planta = signal<number | null>(null);
  readonly periodo = signal<Periodo>('30');
  readonly desde = signal<string>(haceDias(29));
  readonly hasta = signal<string>(this.hoy);
  readonly datos = signal<Tendencias | null>(null);
  readonly cargando = signal<boolean>(false);
  readonly error = signal<string>('');
  readonly punto = signal<number | null>(null);
  readonly enTabla = signal<ReadonlySet<number>>(new Set());
  readonly exportando = signal<boolean>(false);
  readonly errorExcel = signal<string>('');
  readonly tema = signal<Tema>(localStorage.getItem(CLAVE_TEMA) === 'oscuro' ? 'oscuro' : 'claro');

  readonly puntoActual = computed(() => {
    const puntos = this.datos()?.puntos ?? [];
    return puntos.find(p => p.id_punto_muestreo === this.punto()) ?? puntos.at(0) ?? null;
  });

  readonly errorFechas = computed(() => {
    const desde = this.desde();
    const hasta = this.hasta();
    if (!desde || !hasta) return 'Elija las dos fechas.';
    if (desde > hasta) return 'La fecha inicial no puede ser posterior a la final.';
    const dias = (new Date(hasta).getTime() - new Date(desde).getTime()) / 86_400_000 + 1;
    return dias > DIAS_MAXIMO ? `Elija un periodo de hasta ${DIAS_MAXIMO} días.` : '';
  });

  constructor() {
    const desde = this.consulta.get('desde');
    const hasta = this.consulta.get('hasta');
    if (desde && hasta) {
      this.periodo.set('personalizado');
      this.desde.set(desde);
      this.hasta.set(hasta);
    }
    this.cargarPlantas();
  }

  cargarPlantas(): void {
    this.error.set('');
    this.plantasService.getPlantas({ estado: true, ordering: 'nombre_planta', page_size: 100 }).subscribe({
      next: (response) => {
        this.plantas.set(response.results);
        const ultima = Number(this.consulta.get('planta') ?? localStorage.getItem(CLAVE_PLANTA));
        const planta = response.results.find(p => p.id_planta === ultima) ?? response.results[0];
        this.planta.set(planta?.id_planta ?? null);
        this.plantasCargadas.set(true);
        this.cargar();
      },
      error: (err: AppHttpError) => {
        this.error.set(err.mensajeGeneral || 'Error al cargar las plantas.');
        this.plantasCargadas.set(true);
      },
    });
  }

  elegirPlanta(id: number): void {
    this.planta.set(id);
    localStorage.setItem(CLAVE_PLANTA, String(id));
    this.punto.set(null);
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
    const planta = this.planta();
    if (planta === null || this.errorFechas()) return;
    this.carga?.unsubscribe();
    this.cargando.set(true);
    this.error.set('');
    this.errorExcel.set('');
    this.carga = this.tendenciasService.getTendencias(planta, this.desde(), this.hasta()).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        // Se mantiene el punto elegido; si no está, el primero que tenga mediciones
        const puntos = datos.puntos;
        if (!puntos.some(p => p.id_punto_muestreo === this.punto())) {
          const conDatos = puntos.find(p => p.parametros.some(s => s.mediciones.length > 0));
          this.punto.set((conDatos ?? puntos[0])?.id_punto_muestreo ?? null);
        }
        this.cargando.set(false);
      },
      error: (err: AppHttpError) => {
        this.error.set(err.mensajeGeneral || 'No se pudieron cargar las tendencias.');
        this.cargando.set(false);
      },
    });
  }

  /** Descarga el punto y el periodo que se están viendo. */
  exportarExcel(): void {
    const planta = this.planta();
    const datos = this.datos();
    const punto = this.puntoActual();
    if (planta === null || !datos || this.errorFechas() || this.exportando()) return;
    this.exportando.set(true);
    this.errorExcel.set('');
    this.tendenciasService.getExcel(planta, datos.desde, datos.hasta, punto?.id_punto_muestreo ?? null).subscribe({
      next: (archivo) => {
        const partes = ['Tendencias', datos.nombre_planta, punto?.nombre_punto_muestreo, datos.desde, 'a', datos.hasta];
        const nombre = partes.filter(Boolean).join(' ').replace(/[\\/:*?"<>|]/g, '-');
        const enlace = document.createElement('a');
        enlace.href = URL.createObjectURL(archivo);
        enlace.download = `${nombre}.xlsx`;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(enlace.href));
        this.exportando.set(false);
      },
      error: (err: AppHttpError) => {
        this.errorExcel.set(err.status === 400 && err.mensajeGeneral
          ? err.mensajeGeneral
          : 'No se pudo generar el archivo de Excel. Intente de nuevo.');
        this.exportando.set(false);
      },
    });
  }

  alternarTabla(serie: SerieTendencia): void {
    const ids = new Set(this.enTabla());
    if (!ids.delete(serie.id_parametro)) ids.add(serie.id_parametro);
    this.enTabla.set(ids);
  }

  medicionesDe(idPunto: number): number {
    const punto = this.datos()?.puntos.find(p => p.id_punto_muestreo === idPunto);
    return punto?.parametros.reduce((total, s) => total + s.mediciones.length, 0) ?? 0;
  }

  textoLimite(serie: SerieTendencia): string {
    const limite = serie.limite;
    return limite ? formatRango(limite.limite_inferior, limite.limite_superior) : '';
  }

  tieneLimites(serie: SerieTendencia): boolean {
    return serie.mediciones.some(m => m.limite_inferior !== null || m.limite_superior !== null);
  }

  /**
   * El color va por el orden de la tarjeta en el punto: así las tarjetas vecinas nunca repiten
   * color (hasta 6 parámetros) y la paleta completa se ve.
   */
  colorDe(posicion: number): ColorTarjeta {
    const colores = this.tema() === 'oscuro' ? COLORES_PARAMETRO_OSCURO : COLORES_PARAMETRO;
    return colores[posicion % colores.length];
  }

  elegirTema(tema: Tema): void {
    this.tema.set(tema);
    localStorage.setItem(CLAVE_TEMA, tema);
  }

  rango(inferior: string | null, superior: string | null): string {
    return formatRango(inferior, superior) || '—';
  }
}
