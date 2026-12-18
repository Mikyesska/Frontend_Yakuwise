import { describe, expect, it } from 'vitest';
import { nombreJpg, reducirFoto } from './fotos';

describe('fotos', () => {
  it('nombra la foto reducida como JPG', () => {
    expect(nombreJpg('IMG_2024.HEIC')).toBe('IMG_2024.jpg');
    expect(nombreJpg('captura.png')).toBe('captura.jpg');
    expect(nombreJpg('.png')).toBe('foto.jpg');
  });

  it('deja pasar lo que no es imagen para que el servidor lo rechace', async () => {
    const archivo = new File(['hola'], 'nota.txt', { type: 'text/plain' });
    expect(await reducirFoto(archivo)).toBe(archivo);
  });
});
