/** Reglas para evaluar un valor mientras el operador lo escribe. */

export type EstadoMedicion = 'vacio' | 'invalido' | 'imposible' | 'fuera' | 'conforme' | 'sin-limite';

export interface EvaluacionMedicion {
  estado: EstadoMedicion;
  /** Valor con punto decimal, listo para enviar. Solo si se puede guardar. */
  valor: string | null;
  mensaje: string;
}

export interface RangosMedicion {
  valor_minimo: string | null;
  valor_maximo: string | null;
  limite: { limite_inferior: string | null; limite_superior: string | null } | null;
}

// Hasta 10 enteros y 4 decimales (DecimalField max_digits=14, decimal_places=4)
const NUMERO_REGEX = /^-?\d{1,10}([.,]\d{1,4})?$/;
// "1,200" puede ser mil doscientos o uno con dos décimas: no se adivina
const COMA_AMBIGUA_REGEX = /^-?[1-9]\d{0,2},\d{3}$/;

export function formatRango(inferior: string | null, superior: string | null): string {
  if (inferior !== null && superior !== null) return `${inferior} – ${superior}`;
  if (superior !== null) return `≤ ${superior}`;
  if (inferior !== null) return `≥ ${inferior}`;
  return '';
}

function estaFuera(valor: number, minimo: string | null, maximo: string | null): boolean {
  return (minimo !== null && valor < Number(minimo)) || (maximo !== null && valor > Number(maximo));
}

export function evaluarMedicion(texto: string, rangos: RangosMedicion): EvaluacionMedicion {
  const limpio = texto.trim();
  if (!limpio) {
    return { estado: 'vacio', valor: null, mensaje: '' };
  }
  if (COMA_AMBIGUA_REGEX.test(limpio)) {
    return {
      estado: 'invalido',
      valor: null,
      mensaje: `Use punto para los decimales: ${limpio.replace(',', '.')} o ${limpio.replace(',', '')}.`,
    };
  }
  if (!NUMERO_REGEX.test(limpio)) {
    return { estado: 'invalido', valor: null, mensaje: 'Ingrese un número con hasta 4 decimales.' };
  }

  const valor = limpio.replace(',', '.');
  const numero = Number(valor);
  if (estaFuera(numero, rangos.valor_minimo, rangos.valor_maximo)) {
    return {
      estado: 'imposible',
      valor: null,
      mensaje: `Valor imposible (${formatRango(rangos.valor_minimo, rangos.valor_maximo)}). Revise lo digitado.`,
    };
  }

  const limite = rangos.limite;
  if (!limite) {
    return { estado: 'sin-limite', valor, mensaje: '' };
  }
  if (estaFuera(numero, limite.limite_inferior, limite.limite_superior)) {
    const sobre = limite.limite_superior !== null && numero > Number(limite.limite_superior);
    return {
      estado: 'fuera',
      valor,
      mensaje: `${sobre ? 'Sobre' : 'Bajo'} el límite permitido (${formatRango(limite.limite_inferior, limite.limite_superior)}).`,
    };
  }
  return { estado: 'conforme', valor, mensaje: 'Dentro del límite.' };
}
