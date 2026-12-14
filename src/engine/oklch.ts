// Operaciones de color en OKLCH: el espacio donde "más claro", "más intenso" y "otro tono" se ven como se dicen.
// Todo color que sale de aquí pasa por toGamut, así siempre es un HEX que la pantalla puede mostrar.
import { converter, formatHex, parse, toGamut, type Oklch } from 'culori';

const aOklchConv = converter('oklch');
const alGamut = toGamut('rgb', 'oklch');

export interface ColorOk { l: number; c: number; h: number }

/** Bajo este croma el tono no se percibe: el color se trata como gris (acromático). */
export const CROMA_ACROMATICO = 0.03;

export function aOk(hex: string): ColorOk {
  const o = aOklchConv(parse(hex)) as Oklch | undefined;
  return { l: o?.l ?? 0, c: o?.c ?? 0, h: o?.h ?? 0 };
}

export function aHex({ l, c, h }: ColorOk): string {
  const enRango: Oklch = { mode: 'oklch', l: Math.min(1, Math.max(0, l)), c: Math.max(0, c), h: ((h % 360) + 360) % 360 };
  return formatHex(alGamut(enRango)).toUpperCase();
}

export const esAcromatico = (hex: string) => aOk(hex).c < CROMA_ACROMATICO;

/** Distancia entre dos tonos en grados, por el camino corto del círculo (0 a 180). */
export function distanciaTono(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(d, 360 - d);
}

/** Diferencia de tono entre dos colores, o null si alguno es gris (su tono no significa nada). */
export function distanciaTonoHex(a: string, b: string): number | null {
  const oa = aOk(a), ob = aOk(b);
  if (oa.c < CROMA_ACROMATICO || ob.c < CROMA_ACROMATICO) return null;
  return distanciaTono(oa.h, ob.h);
}

export const cambiarL = (hex: string, dl: number) => { const o = aOk(hex); return aHex({ ...o, l: o.l + dl }); };
export const multiplicarC = (hex: string, f: number) => { const o = aOk(hex); return aHex({ ...o, c: o.c * f }); };
export const rotarTono = (hex: string, grados: number) => { const o = aOk(hex); return aHex({ ...o, h: o.h + grados }); };

// ───────── Formatos para mostrar y exportar ─────────

const rgbDe = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};

export function formatoRgb(hex: string): string {
  const [r, g, b] = rgbDe(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

export function formatoHsl(hex: string): string {
  const [r, g, b] = rgbDe(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d > 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

export function formatoOklch(hex: string): string {
  const { l, c, h } = aOk(hex);
  return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${c < CROMA_ACROMATICO ? 0 : h.toFixed(1)})`;
}

/**
 * CMYK aproximado con la conversión ingenua desde RGB. No reemplaza una prueba de color de imprenta:
 * cada máquina y papel dan un resultado distinto.
 */
export function formatoCmyk(hex: string): string {
  const [r, g, b] = rgbDe(hex).map((v) => v / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return 'C0 M0 Y0 K100';
  const f = (v: number) => Math.round(((1 - v - k) / (1 - k)) * 100);
  return `C${f(r)} M${f(g)} Y${f(b)} K${Math.round(k * 100)}`;
}
