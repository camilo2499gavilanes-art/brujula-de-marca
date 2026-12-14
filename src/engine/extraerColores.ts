// Extrae los colores dominantes de una imagen (píxeles RGBA), sin servicios externos.
import { deltaEOK } from './colorUtil';

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0').toUpperCase();

/**
 * Agrupa los píxeles en cubetas de 4 bits por canal, ordena por frecuencia y une las cubetas
 * que quedan a menos de `umbral` ΔE OK. Ignora píxeles casi transparentes.
 */
export function extraerColoresDominantes(rgba: Uint8ClampedArray | number[], maximo = 5, umbral = 0.08): string[] {
  const cubetas = new Map<number, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    const clave = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const c = cubetas.get(clave) ?? { r: 0, g: 0, b: 0, n: 0 };
    c.r += r; c.g += g; c.b += b; c.n += 1;
    cubetas.set(clave, c);
  }
  const ordenadas = [...cubetas.values()].sort((a, b) => b.n - a.n)
    .map((c) => ({ hex: `#${hex2(c.r / c.n)}${hex2(c.g / c.n)}${hex2(c.b / c.n)}`, n: c.n }));
  const elegidos: string[] = [];
  for (const c of ordenadas) {
    if (elegidos.every((e) => deltaEOK(e, c.hex) >= umbral)) elegidos.push(c.hex);
    if (elegidos.length >= maximo) break;
  }
  return elegidos;
}
