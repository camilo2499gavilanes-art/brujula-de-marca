// Fuentes WOFF del PDF en el navegador. Se precargan al abrir el kit o la exportación: así el service worker las guarda
// en la caché de fuentes y el PDF sale con las letras de la marca aunque después no haya conexión.
import type { OrigenFuentes } from './generar';
import { ARCHIVOS_WOFF } from './archivosWoff';

const absoluta = (u: string) => new URL(u, document.baseURI).href;

export const ORIGEN_NAVEGADOR: OrigenFuentes = {
  archivo: (nombre, peso) => { const u = ARCHIVOS_WOFF[nombre]?.[peso]; return u ? absoluta(u) : undefined; },
  comprobar: async (src) => (await fetch(src)).ok,
};

const precargadas = new Set<string>();

/** Pide (sin esperar) los WOFF del par para que queden en caché. */
export function precargarWoff(par: { titulos: string; texto: string }) {
  for (const nombre of new Set([par.titulos, par.texto])) {
    for (const u of Object.values(ARCHIVOS_WOFF[nombre] ?? {})) {
      const src = absoluta(u);
      if (precargadas.has(src)) continue;
      precargadas.add(src);
      fetch(src).catch(() => precargadas.delete(src));
    }
  }
}
