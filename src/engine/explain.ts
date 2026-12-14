// Razones legibles: cada resultado dice "porque" y nombra las respuestas que lo originan.
import type { Arquetipo, Dimension, Razon } from '../types';
import { DIMENSIONES_DEF } from '../data';
import { traducir, type TratoUI } from '../i18n';
import type { Aporte } from './personality';

export type NivelDimension = 'alta' | 'media_alta' | 'neutra' | 'media_baja' | 'baja';

export function nivelDimension(puntaje: number): NivelDimension {
  if (puntaje >= 70) return 'alta';
  if (puntaje >= 55) return 'media_alta';
  if (puntaje > 45) return 'neutra';
  if (puntaje > 30) return 'media_baja';
  return 'baja';
}

/** "a, b y c". Usa "e" antes de una palabra que suena a "i" (p. ej. "e inclusiva"). */
export function listaHumana(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  const ultimo = items[items.length - 1];
  // "y" pasa a "e" cuando la palabra siguiente empieza con sonido de i ("e inclusiva", pero "y hielo").
  const conjuncion = /^h?i(?![aeouáéóú])/i.test(ultimo) ? 'e' : 'y';
  return `${items.slice(0, -1).join(', ')} ${conjuncion} ${ultimo}`;
}

function etiquetas(aportes: Aporte[], trato: TratoUI): string[] {
  const vistas = new Set<string>();
  const res: string[] = [];
  for (const a of aportes) {
    const texto = a.supuesto ? traducir('explicacion.supuesto', { etiqueta: a.etiqueta }, trato) : a.etiqueta;
    if (vistas.has(texto)) continue;
    vistas.add(texto);
    res.push(texto);
  }
  return res;
}

const preguntasDe = (aportes: Aporte[]) => [...new Set(aportes.map((a) => a.preguntaId))];
const nombreDimension = (d: Dimension) => DIMENSIONES_DEF.find((x) => x.id === d)?.nombre ?? d;

/** Razón de una dimensión: las tres respuestas que más la mueven en la dirección del puntaje. */
export function razonDimension(d: Dimension, puntaje: number, aportes: Aporte[], trato: TratoUI = 'tu'): Razon {
  const dimension = nombreDimension(d);
  const nivel = nivelDimension(puntaje);
  const nivelTexto = traducir(`diagnostico.niveles.${nivel}`, {}, trato);
  if (aportes.length === 0) return { texto: traducir('explicacion.sinDatos', { dimension }, trato), preguntas: [] };
  if (nivel === 'neutra') return { texto: traducir('explicacion.neutra', { dimension }, trato), preguntas: preguntasDe(aportes) };
  const signo = puntaje > 50 ? 1 : -1;
  const aFavor = aportes.filter((a) => Math.sign(a.valor) === signo).slice(0, 3);
  const elegidas = etiquetas(aFavor.filter((a) => a.contexto !== 'palabraNo'), trato);
  const descartadas = etiquetas(aFavor.filter((a) => a.contexto === 'palabraNo'), trato);
  const clave = elegidas.length && descartadas.length ? 'ambas' : elegidas.length ? 'elegidas' : 'descartadas';
  return {
    texto: traducir(`explicacion.${clave}`, { dimension, nivel: nivelTexto, elegidas: listaHumana(elegidas), descartadas: listaHumana(descartadas) }, trato),
    preguntas: preguntasDe(aportes.filter((a) => Math.sign(a.valor) === signo)),
  };
}

/** Razón de un arquetipo: primero la frase elegida en E4, luego las señales indirectas más fuertes. */
export function razonArquetipo(_a: Arquetipo, aportes: Aporte[], trato: TratoUI = 'tu'): Razon {
  const aFavor = aportes.filter((x) => x.valor > 0).slice(0, 3);
  const elegidas = etiquetas(aFavor.filter((x) => x.contexto !== 'palabraNo'), trato);
  const descartadas = etiquetas(aFavor.filter((x) => x.contexto === 'palabraNo'), trato);
  if (elegidas.length === 0 && descartadas.length === 0) return { texto: '', preguntas: [] };
  const clave = descartadas.length && elegidas.length ? 'arquetipoDescartadas' : 'arquetipo';
  return {
    texto: traducir(`explicacion.${clave}`, { elegidas: listaHumana(elegidas.length ? elegidas : descartadas), descartadas: listaHumana(descartadas) }, trato),
    preguntas: preguntasDe(aportes.filter((x) => x.valor > 0)),
  };
}
