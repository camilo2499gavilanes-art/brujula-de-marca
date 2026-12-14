// Contraste WCAG 2.2 de los pares de la paleta y tonos "para letras".
// Nunca se redondea hacia arriba: 4.49:1 falla aunque se vea casi igual a 4.5.
import { wcagContrast } from 'culori';
import type { ParContraste, Rol } from '../types';
import { aHex, aOk } from './oklch';

export const ROLES: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];
export const MINIMO_TEXTO = 4.5;
export const MINIMO_GRANDE = 3;
export const MINIMO_AAA = 7;

export const contraste = (a: string, b: string) => wcagContrast(a, b);

export function nivelContraste(ratio: number): ParContraste['nivel'] {
  if (ratio >= MINIMO_AAA) return 'AAA';
  if (ratio >= MINIMO_TEXTO) return 'AA';
  if (ratio >= MINIMO_GRANDE) return 'AA_grande';
  return 'falla';
}

/** Muestra la razón truncada a dos decimales (4.499 → "4.49"), para no aprobar en pantalla lo que falla. */
export function textoRatio(ratio: number): string {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}

/** Los diez pares posibles entre los cinco roles. */
export function matrizContraste(colores: Record<Rol, string>): ParContraste[] {
  const pares: ParContraste[] = [];
  ROLES.forEach((a, i) => ROLES.slice(i + 1).forEach((b) => {
    const ratio = contraste(colores[a], colores[b]);
    pares.push({ par: [a, b], ratio, nivel: nivelContraste(ratio) });
  }));
  return pares;
}

/**
 * Variante del mismo tono con otra luminosidad que llega al contraste pedido sobre el fondo.
 * Busca la luminosidad más cercana a la original que cumple (más oscura sobre fondo claro, más clara sobre oscuro).
 * Devuelve null si el color ya cumple.
 */
export function tonoParaLetras(hex: string, fondo: string, minimo = MINIMO_TEXTO): string | null {
  if (contraste(hex, fondo) >= minimo) return null;
  const o = aOk(hex);
  const fondoClaro = aOk(fondo).l > 0.5;
  // Búsqueda binaria sobre L entre el color y el extremo (0 o 1).
  let cumple = fondoClaro ? 0 : 1, falla = o.l;
  for (let i = 0; i < 30; i++) {
    const medio = (cumple + falla) / 2;
    if (contraste(aHex({ ...o, l: medio }), fondo) >= minimo) cumple = medio; else falla = medio;
  }
  let candidato = aHex({ ...o, l: cumple });
  // El paso a HEX redondea: si quedó justo por debajo, se corre un poco más hacia el extremo.
  for (let paso = 0; paso < 20 && contraste(candidato, fondo) < minimo; paso++) {
    cumple += fondoClaro ? -0.005 : 0.005;
    candidato = aHex({ ...o, l: cumple });
  }
  return contraste(candidato, fondo) >= minimo ? candidato : (fondoClaro ? '#000000' : '#FFFFFF');
}
