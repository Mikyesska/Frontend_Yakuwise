/** Cálculos de escalas para los gráficos de tendencia (sin dependencias de Angular). */

const DIA_MS = 24 * 60 * 60 * 1000;

/** Marcas "redondas" (1, 2, 2.5, 5 × 10ⁿ) que cubren [minimo, maximo]. */
export function marcasRedondas(minimo: number, maximo: number, cantidad = 5): number[] {
  if (!Number.isFinite(minimo) || !Number.isFinite(maximo)) return [];
  if (minimo === maximo) {
    const margen = Math.abs(minimo) * 0.1 || 1;
    minimo -= margen;
    maximo += margen;
  }
  const paso = pasoRedondo((maximo - minimo) / Math.max(cantidad - 1, 1));
  const inicio = Math.floor(minimo / paso) * paso;
  const fin = Math.ceil(maximo / paso) * paso;
  const marcas: number[] = [];
  for (let i = 0; inicio + i * paso <= fin + paso / 2; i++) {
    marcas.push(redondear(inicio + i * paso, paso));
  }
  return marcas;
}

function pasoRedondo(bruto: number): number {
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const fraccion = bruto / potencia;
  const factor = fraccion <= 1 ? 1 : fraccion <= 2 ? 2 : fraccion <= 2.5 ? 2.5 : fraccion <= 5 ? 5 : 10;
  return factor * potencia;
}

/** Quita el ruido de coma flotante (0.30000000000000004 → 0.3). */
function redondear(valor: number, paso: number): number {
  const decimales = Math.max(0, -Math.floor(Math.log10(paso)) + 1);
  return Number(valor.toFixed(decimales));
}

/** Texto de una marca del eje: completo bajo 10 000 y compacto desde ahí (12K, 1.5M). */
export function textoMarca(valor: number, marcas: number[]): string {
  const maximo = Math.max(...marcas.map(Math.abs));
  if (maximo >= 1_000_000) return `${Number((valor / 1_000_000).toFixed(2))}M`;
  if (maximo >= 10_000) return `${Number((valor / 1000).toFixed(1))}K`;
  const paso = marcas.length > 1 ? Math.abs(marcas[1] - marcas[0]) : 1;
  const decimales = Math.max(0, Math.min(4, -Math.floor(Math.log10(paso)) + (paso % 1 === 0.5 ? 1 : 0)));
  return valor.toFixed(paso % 1 === 0 ? 0 : decimales).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

/** Fecha local a partir de 'YYYY-MM-DD' y 'HH:MM' (sin conversión de zona horaria). */
export function instante(fecha: string, hora = '00:00'): number {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [h, m] = hora.split(':').map(Number);
  return new Date(anio, mes - 1, dia, h, m).getTime();
}

/** Inicio de cada día marcado en el eje: como máximo `cantidad`, con un paso de días entero. */
export function marcasDeDias(desde: string, hasta: string, cantidad: number): number[] {
  const inicio = instante(desde);
  const dias = Math.round((instante(hasta) - inicio) / DIA_MS) + 1;
  const paso = Math.max(1, Math.ceil(dias / Math.max(cantidad, 1)));
  const marcas: number[] = [];
  for (let d = 0; d < dias; d += paso) {
    const fecha = new Date(inicio);
    fecha.setDate(fecha.getDate() + d);
    marcas.push(fecha.getTime());
  }
  return marcas;
}

/** 'YYYY-MM-DD' de una fecha local. */
export function fechaIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/** Índice del elemento con x más cercana (xs ordenadas de menor a mayor). */
export function indiceMasCercano(xs: number[], x: number): number {
  if (xs.length === 0) return -1;
  let bajo = 0;
  let alto = xs.length - 1;
  while (bajo < alto) {
    const medio = (bajo + alto) >> 1;
    if (xs[medio] < x) bajo = medio + 1;
    else alto = medio;
  }
  return bajo > 0 && x - xs[bajo - 1] <= xs[bajo] - x ? bajo - 1 : bajo;
}
