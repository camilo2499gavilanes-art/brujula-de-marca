// Posición objetivo de la marca en el mapa de color (sección "Posición objetivo de la marca" del brief):
// T = 0.40 E + 0.25 P + 0.15 A + 0.20 N, con D3 moviendo el peso de N entre 0.30 (encajar) y 0.10 (destacar).
import type { Arquetipo, ObjetivoColor, PuntoMapa, Razon, Respuesta, ValorDeslizadores, ValorPares } from '../types';
import { arquetipoPorId, emocionPorId, nichoPorId, paletaPorId } from '../data';
import { traducir, type TratoUI } from '../i18n';
import { listaHumana } from './explain';
import { valorDe } from './recorrido';
import { BRIEF, type Calibrado } from './calibracion';

// Valores iniciales (calibrables en src/data/calibracion.json): P parte de (0, 0, 0.5); pesos 0.40 E, 0.25 P, 0.15 A y 0.20 N;
// N sube a 0.30 con "Encajar" y baja a 0.10 con "Destacar"; "Genérico" en F2 lo baja a la mitad; A = 0.7 principal + 0.3 secundario.
export const PUNTO_PARTIDA: PuntoMapa = { x: 0, y: 0, croma: BRIEF.v['objetivo.cromaPartida'] };

type Pesos = { E: number; P: number; A: number; N: number };
type Componente = keyof Pesos;
const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const recortarPunto = (p: PuntoMapa): PuntoMapa => ({ x: entre(p.x, -1, 1), y: entre(p.y, -1, 1), croma: entre(p.croma, 0, 1) });

function sumar(a: PuntoMapa, d: Partial<PuntoMapa> | undefined, f = 1): PuntoMapa {
  return { x: a.x + (d?.x ?? 0) * f, y: a.y + (d?.y ?? 0) * f, croma: a.croma + (d?.croma ?? 0) * f };
}
function promedio(puntos: PuntoMapa[]): PuntoMapa | null {
  if (puntos.length === 0) return null;
  const s = puntos.reduce((acc, p) => sumar(acc, p), { x: 0, y: 0, croma: 0 });
  return { x: s.x / puntos.length, y: s.y / puntos.length, croma: s.croma / puntos.length };
}
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/**
 * P: punto de partida (0, 0, 0.5) más los desplazamientos de E2, D6 y F3.
 * En el mapa cada polo aplica su propio desplazamiento por |valor − 4| / 3: los de la tabla ya apuntan en
 * direcciones opuestas, y restar el polo contrario los duplicaría.
 */
export function desplazamientosP(respuestas: Record<string, Respuesta>, cal: Calibrado = BRIEF): { punto: PuntoMapa; polos: string[] } {
  let punto: PuntoMapa = { x: 0, y: 0, croma: cal.v['objetivo.cromaPartida'] };
  const polos: string[] = [];
  const e2 = cal.pregunta('E2');
  const valoresE2 = (valorDe(respuestas, 'E2') ?? {}) as ValorDeslizadores;
  for (const d of e2?.deslizadores ?? []) {
    const v = valoresE2[d.id];
    if (typeof v !== 'number' || v === 4) continue;
    const t = (v - 4) / 3;
    const polo = t > 0 ? d.derecha : d.izquierda;
    punto = sumar(punto, polo.efectos?.mapa, Math.abs(t));
    if (Math.abs(t) >= 2 / 3 && polo.efectos?.mapa) polos.push(polo.etiqueta);
  }
  const d6 = cal.pregunta('D6')?.opciones?.find((o) => o.id === valorDe(respuestas, 'D6'));
  if (d6?.efectos?.mapa) { punto = sumar(punto, d6.efectos.mapa); polos.push(d6.etiqueta); }
  const f3 = cal.pregunta('F3');
  const pares = (valorDe(respuestas, 'F3') ?? {}) as ValorPares;
  for (const d of f3?.deslizadores ?? []) {
    const lado = pares[d.id];
    if (lado === 'izquierda' || lado === 'derecha') punto = sumar(punto, d[lado].efectos?.mapa);
  }
  return { punto: recortarPunto(punto), polos };
}

/**
 * Pesos de E, P, A y N según D3 (encajar ↔ destacar) y F2 (genérico). Suman 1. Los pesos calibrados se reparten
 * en proporción (no hace falta que sumen 1); los de "Encajar" y "Destacar" son la parte de N en cada extremo de D3.
 */
export function pesosObjetivo(respuestas: Record<string, Respuesta>, cal: Calibrado = BRIEF): Pesos {
  const v = cal.v;
  const suma = v['objetivo.pesoE'] + v['objetivo.pesoP'] + v['objetivo.pesoA'] + v['objetivo.pesoN'];
  const base: Pesos = suma > 0
    ? { E: v['objetivo.pesoE'] / suma, P: v['objetivo.pesoP'] / suma, A: v['objetivo.pesoA'] / suma, N: v['objetivo.pesoN'] / suma }
    : { E: 0.25, P: 0.25, A: 0.25, N: 0.25 };
  const d3 = ((valorDe(respuestas, 'D3') ?? {}) as ValorDeslizadores).encajar_destacar;
  const t = typeof d3 === 'number' ? (d3 - 4) / 3 : 0;
  // 1 → 0.30, 4 → 0.20, 7 → 0.10 con los valores del brief.
  let n = t < 0 ? base.N - t * (v['objetivo.pesoNEncajar'] - base.N) : base.N - t * (base.N - v['objetivo.pesoNDestacar']);
  n = Math.min(0.95, Math.max(0, n));
  if (ids(valorDe(respuestas, 'F2')).includes('generico')) n *= v['objetivo.factorNGenerico'];
  const resto = 1 - base.N;
  const escala = resto > 1e-9 ? (1 - n) / resto : 0;
  return { E: base.E * escala, P: base.P * escala, A: base.A * escala, N: n };
}

/** Punto A: 0.7 × arquetipo principal + 0.3 × secundario. */
export function puntoArquetipos(principal: Arquetipo | null, secundario: Arquetipo | null, cal: Calibrado = BRIEF): PuntoMapa | null {
  const p = principal ? cal.puntoArquetipo(principal) : undefined;
  if (!p) return null;
  const s = secundario ? cal.puntoArquetipo(secundario) : undefined;
  if (!s) return { ...p };
  const w = cal.v['objetivo.pesoArqPrincipal'];
  return { x: w * p.x + (1 - w) * s.x, y: w * p.y + (1 - w) * s.y, croma: w * p.croma + (1 - w) * s.croma };
}

export interface ContextoObjetivo {
  respuestas: Record<string, Respuesta>;
  nicho: string;
  principal: Arquetipo | null;
  secundario: Arquetipo | null;
  manual?: PuntoMapa;
  trato?: TratoUI;
  cal?: Calibrado;
}

export function calcularObjetivo(ctx: ContextoObjetivo): ObjetivoColor {
  const trato = ctx.trato ?? 'tu';
  const t = (clave: string, vars: Record<string, string | number> = {}) => traducir(clave, vars, trato);
  const cal = ctx.cal ?? BRIEF;
  const emociones = ids(valorDe(ctx.respuestas, 'F1')).map((id) => emocionPorId.get(id)).filter((e) => !!e);
  const familiasNicho = (nichoPorId.get(ctx.nicho)?.familiasAfines ?? []).map((id) => paletaPorId.get(id)).filter((f) => !!f);
  const { punto: P, polos } = desplazamientosP(ctx.respuestas, cal);
  const componentes: Record<Componente, PuntoMapa | null> = {
    E: promedio(emociones.map((e) => cal.puntoEmocion(e.id) ?? e.punto)),
    P,
    A: puntoArquetipos(ctx.principal, ctx.secundario, cal),
    N: promedio(familiasNicho.map((f) => f.punto)),
  };
  const base = pesosObjetivo(ctx.respuestas, cal);
  const presentes = (Object.keys(componentes) as Componente[]).filter((k) => componentes[k]);
  const total = presentes.reduce((s, k) => s + base[k], 0);
  const pesos = { E: 0, P: 0, A: 0, N: 0 };
  for (const k of presentes) pesos[k] = base[k] / total;
  let calculado = { x: 0, y: 0, croma: 0 };
  for (const k of presentes) calculado = sumar(calculado, componentes[k]!, pesos[k]);
  calculado = recortarPunto(calculado);

  const razones: Razon[] = [];
  if (emociones.length) razones.push({ texto: t('color.objetivo.emociones', { emociones: listaHumana(emociones.map((e) => e.etiqueta.toLocaleLowerCase('es'))) }), preguntas: ['F1'] });
  if (ctx.principal) {
    const nombres = [ctx.principal, ctx.secundario].filter((a): a is Arquetipo => !!a).map((a) => arquetipoPorId.get(a)?.nombre ?? a);
    razones.push({ texto: t('color.objetivo.personaje', { personajes: listaHumana(nombres) }), preguntas: ['E4'] });
  }
  if (familiasNicho.length) {
    const d3 = ((valorDe(ctx.respuestas, 'D3') ?? {}) as ValorDeslizadores).encajar_destacar;
    const clave = typeof d3 === 'number' && d3 >= 6 ? 'sectorDestacar' : typeof d3 === 'number' && d3 <= 2 ? 'sectorEncajar' : 'sector';
    razones.push({
      texto: t(`color.objetivo.${clave}`, { familias: listaHumana(familiasNicho.map((f) => f.nombre)) }),
      preguntas: clave === 'sector' ? ['A2'] : ['A2', 'D3'],
    });
  }
  if (ids(valorDe(ctx.respuestas, 'F2')).includes('generico')) razones.push({ texto: t('color.objetivo.generico'), preguntas: ['F2'] });
  if (polos.length) razones.push({ texto: t('color.objetivo.escalas', { polos: listaHumana(polos.map((p) => `«${p}»`)) }), preguntas: ['E2', 'D6'] });
  if (ctx.manual) razones.unshift({ texto: t('color.objetivo.manual'), preguntas: [] });

  return { punto: ctx.manual ? recortarPunto(ctx.manual) : calculado, calculado, manual: !!ctx.manual, pesos, razones };
}

/** Describe un punto del mapa en palabras: "cálida, firme y viva". */
export function describirPunto(p: PuntoMapa, trato: TratoUI = 'tu'): string {
  const x = p.x < -0.2 ? 'calida' : p.x > 0.2 ? 'fria' : 'templada';
  const y = p.y < -0.2 ? 'suave' : p.y > 0.2 ? 'firme' : 'media';
  const c = p.croma < 0.4 ? 'grisacea' : p.croma > 0.65 ? 'viva' : 'intermedia';
  return listaHumana([traducir(`color.zona.${x}`, {}, trato), traducir(`color.zona.${y}`, {}, trato), traducir(`color.zona.${c}`, {}, trato)]);
}
