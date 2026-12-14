// Utilidades de color de la Fase 1: normalizar HEX, diferencia ΔE OK y nombre de referencia.
import { differenceEuclidean, formatHex, parse, wcagContrast } from 'culori';
import { NOMBRES_COLOR } from '../data';

const deltaOk = differenceEuclidean('oklab');

/** Devuelve "#RRGGBB" en mayúsculas, o null si el texto no es un color válido. */
export function normalizarHex(texto: string): string | null {
  const limpio = texto.trim();
  const conNumeral = /^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(limpio) ? `#${limpio}` : limpio;
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(conNumeral)) return null;
  const color = parse(conNumeral);
  return color ? formatHex(color).toUpperCase() : null;
}

/** Diferencia de color ΔE OK: distancia euclidiana en OKLab (0 = iguales; 0.08 ≈ muy parecidos). */
export function deltaEOK(a: string, b: string): number {
  return deltaOk(a, b);
}

/** El nombre de referencia más cercano, para que ningún color se muestre solo como mancha. */
export function nombreDeColor(hex: string): string {
  let mejor = NOMBRES_COLOR[0];
  let menor = Infinity;
  for (const c of NOMBRES_COLOR) {
    const d = deltaOk(hex, c.hex);
    if (d < menor) { menor = d; mejor = c; }
  }
  return mejor.nombre;
}

/** Color de texto (casi negro o blanco) con mejor contraste sobre un fondo. */
export function textoSobre(fondo: string): string {
  return wcagContrast(fondo, '#FFFFFF') >= wcagContrast(fondo, '#1A1A1A') ? '#FFFFFF' : '#1A1A1A';
}
