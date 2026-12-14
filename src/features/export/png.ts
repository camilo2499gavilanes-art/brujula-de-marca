// PNG del brand board con html-to-image. La librería se descarga solo al exportar.
import { ALTO_BOARD, ANCHO_BOARD } from '../kit/BrandBoard';
import { descargarUrl } from './descargar';

/** Convierte el board (a tamaño real) en PNG de 1920 × 1080, con las letras de la marca incrustadas. */
export async function pngDelBoard(nodo: HTMLElement): Promise<string> {
  const { toPng } = await import('html-to-image');
  if (typeof document !== 'undefined' && document.fonts) await document.fonts.ready;
  return toPng(nodo, { width: ANCHO_BOARD, height: ALTO_BOARD, canvasWidth: ANCHO_BOARD, canvasHeight: ALTO_BOARD, pixelRatio: 1, preferredFontFormat: 'woff2' });
}

export async function descargarPngBoard(nodo: HTMLElement, archivo: string) {
  descargarUrl(await pngDelBoard(nodo), archivo);
}
