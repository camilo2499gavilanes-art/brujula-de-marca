// Supuestos del modo Exprés: las preguntas que no se hacen toman el valor por defecto del nicho.
import type { PreguntaApp, Proyecto, Respuesta } from '../types';
import { preguntasDelRecorrido, tieneValor } from './recorrido';

type ProyectoBase = Pick<Proyecto, 'duracion' | 'nicho' | 'respuestas'>;

export const CLAVE_GENERAL = '_general';

/** Valor por defecto de una pregunta para un nicho, o undefined si no tiene. */
export function supuestoPara(p: PreguntaApp, nicho: string): unknown {
  const tabla = p.porDefectoPorNicho;
  if (!tabla) return undefined;
  return nicho in tabla ? tabla[nicho] : tabla[CLAVE_GENERAL];
}

/**
 * Respuestas que usan los motores: las reales y, en Exprés, los supuestos del nicho para las preguntas
 * que no están en el recorrido. Un "Aún no lo sé" explícito se respeta y no se reemplaza.
 */
export function respuestasEfectivas(proyecto: ProyectoBase, preguntas: PreguntaApp[]): Record<string, Respuesta> {
  const efectivas: Record<string, Respuesta> = { ...proyecto.respuestas };
  if (proyecto.duracion !== 'expres') return efectivas;
  const enRecorrido = new Set(preguntasDelRecorrido(proyecto, preguntas).map((p) => p.id));
  for (const p of preguntas) {
    if (enRecorrido.has(p.id)) continue;
    const real = proyecto.respuestas[p.id];
    if (real && (real.noSeAun || tieneValor(p, real.valor))) continue;
    const valor = supuestoPara(p, proyecto.nicho);
    if (valor === undefined) continue;
    efectivas[p.id] = { preguntaId: p.id, valor, supuesto: true, actualizada: real?.actualizada ?? '' };
  }
  return efectivas;
}

/** Ids de las preguntas cuyo valor es un supuesto (para marcarlas en el diagnóstico y en el kit). */
export function idsSupuestos(efectivas: Record<string, Respuesta>): string[] {
  return Object.values(efectivas).filter((r) => r.supuesto).map((r) => r.preguntaId);
}
