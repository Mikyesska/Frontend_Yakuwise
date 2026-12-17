import { describe, expect, it } from 'vitest';
import { fechaIso, indiceMasCercano, instante, marcasDeDias, marcasRedondas, textoMarca } from './grafico';

describe('marcasRedondas', () => {
  it('cubre el rango con pasos redondos', () => {
    expect(marcasRedondas(6.3, 9.6)).toEqual([6, 7, 8, 9, 10]);
    expect(marcasRedondas(0, 2400)).toEqual([0, 1000, 2000, 3000]);
  });

  it('no arrastra errores de coma flotante', () => {
    expect(marcasRedondas(0.1, 0.9)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it('abre un rango cuando todos los valores son iguales', () => {
    const marcas = marcasRedondas(7, 7);
    expect(marcas[0]).toBeLessThan(7);
    expect(marcas.at(-1)).toBeGreaterThan(7);
  });
});

describe('textoMarca', () => {
  it('muestra completo bajo 10 000 y compacto desde ahí', () => {
    expect(textoMarca(2500, [0, 2500])).toBe('2500');
    expect(textoMarca(20000, [0, 10000, 20000])).toBe('20K');
  });

  it('usa los decimales del paso', () => {
    const marcas = [0, 0.2, 0.4];
    expect(marcas.map(m => textoMarca(m, marcas))).toEqual(['0', '0.2', '0.4']);
    const medias = [6, 6.5, 7];
    expect(medias.map(m => textoMarca(m, medias))).toEqual(['6', '6.5', '7']);
  });
});

describe('fechas', () => {
  it('lee la fecha y hora locales sin cambiar de día', () => {
    expect(fechaIso(new Date(instante('2026-12-01', '23:30')))).toBe('2026-12-01');
  });

  it('marca como máximo la cantidad pedida de días', () => {
    expect(marcasDeDias('2026-12-01', '2026-12-07', 7)).toHaveLength(7);
    const mes = marcasDeDias('2026-11-17', '2026-12-16', 6);
    expect(mes.length).toBeLessThanOrEqual(6);
    expect(fechaIso(new Date(mes[0]))).toBe('2026-11-17');
  });
});

describe('indiceMasCercano', () => {
  it('elige la x más próxima', () => {
    const xs = [0, 10, 20];
    expect(indiceMasCercano(xs, -5)).toBe(0);
    expect(indiceMasCercano(xs, 14)).toBe(1);
    expect(indiceMasCercano(xs, 16)).toBe(2);
    expect(indiceMasCercano(xs, 99)).toBe(2);
    expect(indiceMasCercano([], 3)).toBe(-1);
  });
});
