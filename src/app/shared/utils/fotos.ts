/** Lado mayor con el que se suben las fotos: suficiente para ver el detalle. */
export const LADO_FOTO = 1600;
export const CALIDAD_FOTO = 0.82;
export const FOTOS_MAXIMAS_ACTIVIDAD = 5;

/**
 * Reduce la foto en el propio celular antes de subirla: de 3-5 MB pasa a
 * unos 300 KB, con lo que se gastan menos datos y se sube más rápido.
 * Si el navegador no puede leerla, se envía tal cual y el servidor decide.
 */
export async function reducirFoto(archivo: File, lado = LADO_FOTO, calidad = CALIDAD_FOTO): Promise<File> {
  if (!archivo.type.startsWith('image/')) return archivo;
  try {
    const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
    const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    const contexto = lienzo.getContext('2d');
    if (!contexto) return archivo;
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    imagen.close();
    const blob = await new Promise<Blob | null>(listo => lienzo.toBlob(listo, 'image/jpeg', calidad));
    if (!blob || blob.size >= archivo.size) return archivo;
    return new File([blob], nombreJpg(archivo.name), { type: 'image/jpeg' });
  } catch {
    return archivo;
  }
}

export function nombreJpg(nombre: string): string {
  return `${nombre.replace(/\.[^.]+$/, '') || 'foto'}.jpg`;
}
