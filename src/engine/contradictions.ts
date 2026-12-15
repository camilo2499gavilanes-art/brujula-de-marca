// Detector de contradicciones: las seis reglas mínimas del brief.
import type { Arquetipo, Motivacion, Respuesta, ValorColoresMarca, ValorDeslizadores, ValorSector } from '../types';
import { arquetipoPorId, nichoPorId, paletaPorId } from '../data';
import { deltaEOK, normalizarHex } from './colorUtil';
import { valorDe } from './recorrido';
import { BRIEF, type Calibrado } from './calibracion';

export type IdContradiccion =
  | 'lujo_accesible' | 'calma_energia' | 'diversion_seria' | 'destacar_color_comun' | 'trato_formal' | 'tension_arquetipos';

export interface Contradiccion {
  id: IdContradiccion;
  /** Las dos respuestas en tensión (ids de pregunta). */
  preguntas: [string, string];
  datos?: Record<string, string>;
}

/** Umbral de parecido entre colores, el mismo que el brief usa para competidores (ΔE OK). Valor inicial calibrable. */
export const UMBRAL_PARECIDO = BRIEF.v['color.parecido'];

const MOTIVACIONES_OPUESTAS: [Motivacion, Motivacion][] = [['estabilidad', 'riesgo_maestria'], ['pertenencia', 'independencia']];

/**
 * "El color más común del sector": con colores en D2, el que más se repite (agrupando los que quedan a
 * menos de ΔE OK 0.10); sin D2, el principal de la primera familia afín del nicho.
 */
export function colorComunDelSector(coloresD2: string[] | undefined, nicho: string, umbral = UMBRAL_PARECIDO): { hex: string; origen: 'D2' | 'nicho' } | null {
  const lista = (coloresD2 ?? []).map(normalizarHex).filter((x): x is string => !!x);
  if (lista.length > 0) {
    let mejor = lista[0], mayor = 0;
    for (const c of lista) {
      const n = lista.filter((otro) => deltaEOK(c, otro) < umbral).length;
      if (n > mayor) { mayor = n; mejor = c; }
    }
    return { hex: mejor, origen: 'D2' };
  }
  const familia = paletaPorId.get(nichoPorId.get(nicho)?.familiasAfines[0] ?? '');
  return familia ? { hex: familia.colores.principal, origen: 'nicho' } : null;
}

export function detectarContradicciones(ctx: {
  respuestas: Record<string, Respuesta>;
  nicho: string;
  principal: Arquetipo | null;
  secundario: Arquetipo | null;
}, cal: Calibrado = BRIEF): Contradiccion[] {
  const { respuestas } = ctx;
  // "6 o más" y "2 o menos" del brief (calibrables), y el parecido entre colores.
  const alto = cal.v['contradicciones.alto'], bajo = cal.v['contradicciones.bajo'], parecido = cal.v['color.parecido'];
  const res: Contradiccion[] = [];
  const e2 = (valorDe(respuestas, 'E2') ?? {}) as ValorDeslizadores;
  const f1 = (valorDe(respuestas, 'F1') ?? []) as string[];
  const g2 = (valorDe(respuestas, 'G2') ?? {}) as ValorDeslizadores;
  const d3 = (valorDe(respuestas, 'D3') ?? {}) as ValorDeslizadores;

  // 1. Exclusiva en 6 o más con precio "Más económico".
  if ((e2.cercana_exclusiva ?? 0) >= alto && valorDe(respuestas, 'D6') === 'economico') res.push({ id: 'lujo_accesible', preguntas: ['E2', 'D6'] });
  // 2. F1 incluye calma y Enérgica en 6 o más.
  if (f1.includes('calma') && (e2.tranquila_energica ?? 0) >= alto) res.push({ id: 'calma_energia', preguntas: ['F1', 'E2'] });
  // 3. F1 incluye diversión y Seria en 2 o menos (muy seria).
  if (f1.includes('diversion') && e2.seria_divertida !== undefined && e2.seria_divertida <= bajo) res.push({ id: 'diversion_seria', preguntas: ['F1', 'E2'] });
  // 4. Destacar en 6 o más, pero el color obligatorio es el más común del sector.
  const obligatorio = normalizarHex(((valorDe(respuestas, 'F4') ?? {}) as ValorColoresMarca).obligatorio ?? '');
  if ((d3.encajar_destacar ?? 0) >= alto && obligatorio) {
    const comun = colorComunDelSector(((valorDe(respuestas, 'D2') ?? {}) as ValorSector).colores, ctx.nicho, parecido);
    if (comun && deltaEOK(obligatorio, comun.hex) < parecido) {
      res.push({ id: 'destacar_color_comun', preguntas: ['D3', 'F4'], datos: { obligatorio, comun: comun.hex, origen: comun.origen } });
    }
  }
  // 5. Trato tú o vos con un tono muy formal (Formal en 2 o menos).
  const trato = valorDe(respuestas, 'G1');
  if ((trato === 'tu' || trato === 'vos') && g2.formal_casual !== undefined && g2.formal_casual <= bajo) res.push({ id: 'trato_formal', preguntas: ['G1', 'G2'], datos: { trato } });
  // 6. Arquetipos principal y secundario con motivaciones opuestas.
  if (ctx.principal && ctx.secundario) {
    const m1 = arquetipoPorId.get(ctx.principal)?.motivacion, m2 = arquetipoPorId.get(ctx.secundario)?.motivacion;
    if (m1 && m2 && MOTIVACIONES_OPUESTAS.some(([a, b]) => (m1 === a && m2 === b) || (m1 === b && m2 === a))) {
      res.push({ id: 'tension_arquetipos', preguntas: ['E4', 'E2'], datos: { principal: ctx.principal, secundario: ctx.secundario } });
    }
  }
  return res;
}
