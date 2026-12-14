// Simulación de daltonismo (protanopia, deuteranopia, tritanopia) y escala de grises con culori.
import { filterDeficiencyDeuter, filterDeficiencyProt, filterDeficiencyTrit, filterGrayscale, formatHex, parse, type Color } from 'culori';
import { deltaEOK } from './colorUtil';

export type Vision = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'grises';
export const VISIONES: Vision[] = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'grises'];
export const DEFICIENCIAS: Exclude<Vision, 'normal' | 'grises'>[] = ['protanopia', 'deuteranopia', 'tritanopia'];

/** Bajo esta diferencia (ΔE OK) dos colores se confunden: la misma que el brief usa para "muy parecidos". */
export const UMBRAL_CONFUSION = 0.08;

const FILTROS: Record<Exclude<Vision, 'normal'>, (c: Color) => Color> = {
  protanopia: filterDeficiencyProt(1),
  deuteranopia: filterDeficiencyDeuter(1),
  tritanopia: filterDeficiencyTrit(1),
  grises: filterGrayscale(1),
};

export function simular(hex: string, vision: Vision): string {
  if (vision === 'normal') return hex;
  const c = parse(hex);
  return c ? (formatHex(FILTROS[vision](c)) ?? hex).toUpperCase() : hex;
}

/** Deficiencias en las que el principal y el acento quedan a menos de 0.08 de ΔE OK. */
export function confusionesPrincipalAcento(principal: string, acento: string): typeof DEFICIENCIAS {
  return DEFICIENCIAS.filter((v) => deltaEOK(simular(principal, v), simular(acento, v)) < UMBRAL_CONFUSION);
}
