// PNG con html-to-image: el brand board y los bocetos del manual. La librería se descarga solo al exportar.
import { ALTO_BOARD, ANCHO_BOARD } from '../kit/BrandBoard';
import { descargarUrl } from './descargar';

async function aPng(nodo: HTMLElement, opciones: Parameters<typeof import('html-to-image').toPng>[1]) {
  const { toPng } = await import('html-to-image');
  if (typeof document !== 'undefined' && document.fonts) await document.fonts.ready;
  return toPng(nodo, { preferredFontFormat: 'woff2', ...opciones });
}

/** Convierte el board (a tamaño real) en PNG de 1920 × 1080, con las letras de la marca incrustadas. */
export function pngDelBoard(nodo: HTMLElement): Promise<string> {
  return aPng(nodo, { width: ANCHO_BOARD, height: ALTO_BOARD, canvasWidth: ANCHO_BOARD, canvasHeight: ALTO_BOARD, pixelRatio: 1 });
}

/** Un boceto (SVG en pantalla) en PNG al doble de resolución, con su tamaño para ubicarlo en el PDF. */
export async function pngDeNodo(nodo: HTMLElement): Promise<{ imagen: string; ancho: number; alto: number }> {
  const ancho = nodo.offsetWidth, alto = nodo.offsetHeight;
  return { imagen: await aPng(nodo, { width: ancho, height: alto, pixelRatio: 2 }), ancho, alto };
}

export async function descargarPngBoard(nodo: HTMLElement, archivo: string) {
  descargarUrl(await pngDelBoard(nodo), archivo);
}
