import { describe, expect, it } from 'vitest';
import { evaluarMedicion, formatRango } from './medicion';

const ph = {
  valor_minimo: '0',
  valor_maximo: '14',
  limite: { limite_inferior: '6.5', limite_superior: '8.5' },
};
const dqo = { valor_minimo: '0', valor_maximo: null, limite: null };

describe('evaluarMedicion', () => {
  it.each([
    ['', 'vacio', null],
    ['7.2', 'conforme', '7.2'],
    ['7,2', 'conforme', '7.2'],
    [' 6.5 ', 'conforme', '6.5'],
    ['8.5', 'conforme', '8.5'],
    ['8.51', 'fuera', '8.51'],
    ['6', 'fuera', '6'],
    ['72', 'imposible', null],
    ['-1', 'imposible', null],
    ['7..2', 'invalido', null],
    ['abc', 'invalido', null],
    ['7.12345', 'invalido', null],
  ])('pH "%s" → %s', (texto, estado, valor) => {
    expect(evaluarMedicion(texto, ph)).toMatchObject({ estado, valor });
  });

  it('no adivina si la coma separa miles o decimales', () => {
    expect(evaluarMedicion('1,200', dqo).estado).toBe('invalido');
    expect(evaluarMedicion('0,125', dqo)).toMatchObject({ estado: 'sin-limite', valor: '0.125' });
    expect(evaluarMedicion('1200', dqo)).toMatchObject({ estado: 'sin-limite', valor: '1200' });
  });
});

describe('formatRango', () => {
  it('admite límites abiertos', () => {
    expect(formatRango('6.5', '8.5')).toBe('6.5 – 8.5');
    expect(formatRango(null, '35')).toBe('≤ 35');
    expect(formatRango('2', null)).toBe('≥ 2');
    expect(formatRango(null, null)).toBe('');
  });
});
