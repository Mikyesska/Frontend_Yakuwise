import { Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MedicionTendencia } from '../../../../shared/interfaces/tendencias-interface';
import { formatRango } from '../../../../shared/utils/medicion';
import { indiceMasCercano, instante, marcasDeDias, marcasRedondas, textoMarca } from '../../../../shared/utils/grafico';

const ALTO = 240;
const MARGEN = { arriba: 16, derecha: 76, abajo: 28 };
const DIA_MS = 24 * 60 * 60 * 1000;
// Separación mínima entre las etiquetas "Máx." y "Mín." para que no se monten
const SEPARACION_ETIQUETAS = 14;

interface PuntoGrafico {
  x: number;
  y: number;
  medicion: MedicionTendencia;
}

interface LineaLimite {
  ruta: string;
  etiqueta: string;
  yEtiqueta: number;
}

@Component({
  selector: 'app-trend-chart',
  imports: [DatePipe, MatIconModule],
  templateUrl: './trend-chart-component.html',
  styleUrl: './trend-chart-component.scss',
})

export class TrendChartComponent {
  readonly mediciones = input.required<MedicionTendencia[]>();
  readonly unidad = input<string>('');
  readonly nombre = input<string>('');
  readonly desde = input.required<string>();
  readonly hasta = input.required<string>();

  readonly alto = ALTO;
  readonly ancho = signal<number>(0);
  readonly activo = signal<number | null>(null);

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    const observador = new ResizeObserver(([entrada]) => this.ancho.set(Math.floor(entrada.contentRect.width)));
    observador.observe(host);
    inject(DestroyRef).onDestroy(() => observador.disconnect());
  }

  readonly modelo = computed(() => {
    const ancho = this.ancho();
    const mediciones = this.mediciones();
    if (ancho === 0 || mediciones.length === 0) return null;

    const numeros = (campo: 'valor' | 'limite_inferior' | 'limite_superior') =>
      mediciones.map(m => m[campo]).filter((v): v is string => v !== null).map(Number);
    const todos = [...numeros('valor'), ...numeros('limite_inferior'), ...numeros('limite_superior')];
    const marcasY = marcasRedondas(Math.min(...todos), Math.max(...todos));
    const textosY = marcasY.map(m => textoMarca(m, marcasY));
    // El margen izquierdo se ajusta a la etiqueta más larga del eje
    const izquierda = Math.max(...textosY.map(t => t.length)) * 7 + 14;

    const x0 = izquierda;
    const x1 = Math.max(ancho - MARGEN.derecha, x0 + 40);
    const y0 = MARGEN.arriba;
    const y1 = ALTO - MARGEN.abajo;
    const tInicio = instante(this.desde());
    const tFin = instante(this.hasta()) + DIA_MS;
    const yMin = marcasY[0];
    const yMax = marcasY.at(-1)!;
    const escalaX = (t: number) => x0 + ((t - tInicio) / (tFin - tInicio)) * (x1 - x0);
    const escalaY = (v: number) => y1 - ((v - yMin) / (yMax - yMin)) * (y1 - y0);

    const puntos: PuntoGrafico[] = mediciones.map(m => ({
      x: escalaX(instante(m.fecha, m.hora)),
      y: escalaY(Number(m.valor)),
      medicion: m,
    }));
    const linea = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');

    const limites = [
      this.lineaLimite(puntos, 'limite_superior', 'Máx.', x0, x1, escalaY),
      this.lineaLimite(puntos, 'limite_inferior', 'Mín.', x0, x1, escalaY),
    ];
    const [superior, inferior] = limites;
    if (superior && inferior && inferior.yEtiqueta - superior.yEtiqueta < SEPARACION_ETIQUETAS) {
      const centro = (superior.yEtiqueta + inferior.yEtiqueta) / 2;
      superior.yEtiqueta = centro - SEPARACION_ETIQUETAS / 2;
      inferior.yEtiqueta = centro + SEPARACION_ETIQUETAS / 2;
    }

    const marcasX = marcasDeDias(this.desde(), this.hasta(), Math.max(3, Math.floor((x1 - x0) / 48))).map(t => ({
      x: escalaX(t),
      fecha: t,
    }));

    return {
      x0, x1, y0, y1,
      marcasY: marcasY.map((valor, i) => ({ y: escalaY(valor), texto: textosY[i] })),
      marcasX,
      puntos,
      linea,
      limites: limites.filter((l): l is LineaLimite => l !== null),
      // Con muchos puntos, los marcadores se reservan para lo que importa
      todosLosMarcadores: puntos.length <= (x1 - x0) / 12,
      xs: puntos.map(p => p.x),
    };
  });

  readonly puntoActivo = computed(() => {
    const indice = this.activo();
    const modelo = this.modelo();
    return indice === null || !modelo ? null : modelo.puntos[indice] ?? null;
  });

  readonly descripcion = computed(() => {
    const mediciones = this.mediciones();
    const fuera = mediciones.filter(m => m.fuera_de_rango).length;
    return `Tendencia de ${this.nombre()}: ${mediciones.length} mediciones` +
      (fuera ? `, ${fuera} fuera de límite.` : ', todas dentro del límite.') +
      ' Use las flechas para recorrer los valores.';
  });

  /** La tarjeta se ancla al lado del punto que tenga más espacio libre. */
  readonly posicionTooltip = computed(() => {
    const punto = this.puntoActivo();
    if (!punto) return null;
    const aLaIzquierda = punto.x > this.ancho() / 2;
    return {
      left: aLaIzquierda ? null : punto.x + 12,
      right: aLaIzquierda ? this.ancho() - punto.x + 12 : null,
      top: Math.max(0, Math.min(punto.y - 36, ALTO - 110)),
    };
  });

  rango(m: MedicionTendencia): string {
    return formatRango(m.limite_inferior, m.limite_superior);
  }

  esMarcado(punto: PuntoGrafico, indice: number, todos: boolean, total: number): boolean {
    return todos || punto.medicion.fuera_de_rango || indice === total - 1;
  }

  alMover(evento: PointerEvent): void {
    const modelo = this.modelo();
    if (!modelo) return;
    const caja = (evento.currentTarget as Element).getBoundingClientRect();
    this.activo.set(indiceMasCercano(modelo.xs, evento.clientX - caja.left));
  }

  alSalir(evento: PointerEvent): void {
    // En pantallas táctiles la tarjeta se queda hasta tocar otro punto o fuera del gráfico
    if (evento.pointerType === 'mouse') this.activo.set(null);
  }

  alTeclear(evento: KeyboardEvent): void {
    const total = this.modelo()?.puntos.length ?? 0;
    if (total === 0) return;
    const actual = this.activo() ?? total - 1;
    const siguiente: Record<string, number> = {
      ArrowLeft: Math.max(0, actual - 1),
      ArrowRight: Math.min(total - 1, actual + 1),
      Home: 0,
      End: total - 1,
    };
    if (evento.key in siguiente) {
      evento.preventDefault();
      this.activo.set(siguiente[evento.key]);
    } else if (evento.key === 'Escape') {
      this.activo.set(null);
    }
  }

  alEnfocar(): void {
    if (this.activo() === null) this.activo.set((this.modelo()?.puntos.length ?? 0) - 1);
  }

  /**
   * Línea de límite: recta si fue igual en todo el periodo; escalonada si cambió,
   * porque cada medición se evaluó con el límite vigente en su fecha.
   */
  private lineaLimite(
    puntos: PuntoGrafico[],
    campo: 'limite_inferior' | 'limite_superior',
    nombre: string,
    x0: number,
    x1: number,
    escalaY: (v: number) => number,
  ): LineaLimite | null {
    const valores = puntos.map(p => p.medicion[campo]);
    const ultimo = valores.at(-1) ?? null;
    if (valores.every(v => v === null)) return null;

    let ruta = '';
    let anterior: string | null = null;
    puntos.forEach((punto, i) => {
      const valor = valores[i];
      const desde = i === 0 ? x0 : (puntos[i - 1].x + punto.x) / 2;
      const hasta = i === puntos.length - 1 ? x1 : (punto.x + puntos[i + 1].x) / 2;
      if (valor !== null) {
        const y = escalaY(Number(valor)).toFixed(1);
        ruta += `${anterior === null ? `M${desde.toFixed(1)},${y}` : `L${desde.toFixed(1)},${y}`}L${hasta.toFixed(1)},${y}`;
      }
      anterior = valor;
    });
    const referencia = ultimo ?? valores.filter(v => v !== null).at(-1)!;
    return { ruta, etiqueta: `${nombre} ${referencia}`, yEtiqueta: escalaY(Number(referencia)) };
  }
}
