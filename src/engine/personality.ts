// Motor de personalidad y arquetipo (sección "Motor de personalidad y arquetipo" del brief).
//
// Decisiones aprobadas para la Fase 1:
// 1. Deslizadores bipolares: el efecto del deslizador es (polo derecho − polo izquierdo) × (valor − 4) / 3.
//    El centro no suma, los extremos suman completo y el polo contrario resta.
// 2. Las palabras "NUNCA" de E3 restan su efecto multiplicado por `factorNo` (0.5).
// 3. Puntaje por dimensión = 50 + 50 × suma / máximo posible, recortado a 0–100. El máximo solo cuenta
//    las preguntas respondidas, para que el modo Exprés no quede diluido.
// 4. Arquetipos: las señales indirectas se normalizan aparte (suma / máximo) y la elección directa de E4
//    (principal 1, secundaria 0.5) pesa el doble: combinado = (2 × E4 + indirecto) / 3.
import type { Arquetipo, Dimension, Efectos, Opcion, PreguntaApp, Respuesta } from '../types';
import { tieneValor } from './recorrido';
import { BRIEF, type Calibrado } from './calibracion';

export const DIMENSIONES: Dimension[] = ['sinceridad', 'emocion', 'competencia', 'sofisticacion', 'rudeza', 'pasion'];
export const ARQUETIPOS: Arquetipo[] = [
  'inocente', 'explorador', 'sabio', 'heroe', 'rebelde', 'mago',
  'persona_comun', 'amante', 'bufon', 'cuidador', 'creador', 'gobernante',
];
/** E4 vale el doble que las señales indirectas (valor calibrable). La elección principal pesa 1 y la secundaria 0.5 (calibrable). */
export const PESO_E4 = BRIEF.v['personalidad.pesoE4'];
export const PESO_PRINCIPAL_E4 = 1;

export type ContextoAporte = 'polo' | 'opcion' | 'palabraNo' | 'fraseDirecta';

/** Un aporte explicable: qué respuesta movió qué puntaje y cuánto. */
export interface Aporte {
  preguntaId: string;
  opcionId: string;
  /** Lo que eligió el usuario, ya redactado: "Cercana", "el valor Honestidad", "el trato tú". */
  etiqueta: string;
  contexto: ContextoAporte;
  valor: number;
  supuesto?: boolean;
}

interface Senal { opcion: Opcion; factor: number; etiqueta: string; elegidaId: string; contexto: ContextoAporte }

export interface ResultadoPersonalidad {
  dimensiones: Record<Dimension, number>;
  arquetipos: Record<Arquetipo, number>;
  principal: Arquetipo | null;
  secundario: Arquetipo | null;
  aportesDimension: Record<Dimension, Aporte[]>;
  aportesArquetipo: Record<Arquetipo, Aporte[]>;
  detalle: {
    sumas: Record<Dimension, number>;
    maximos: Record<Dimension, number>;
    indirectoNormalizado: Record<Arquetipo, number>;
    combinado: Record<Arquetipo, number>;
  };
  hayDatos: boolean;
}

const cero = <K extends string>(claves: K[]) => Object.fromEntries(claves.map((k) => [k, 0])) as Record<K, number>;
const listas = <K extends string, V>(claves: K[]) => Object.fromEntries(claves.map((k) => [k, [] as V[]])) as Record<K, V[]>;
const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function redactar(p: PreguntaApp, opcion: Opcion): string {
  return (p.plantillaAporte ?? '{opcion}').replace('{opcion}', opcion.etiqueta);
}

/** Convierte una respuesta en señales con efectos (sin contar E4, que se trata como elección directa). */
export function senalesDePregunta(p: PreguntaApp, valor: unknown): Senal[] {
  const buscar = (id: string) => p.opciones?.find((o) => o.id === id);
  const deOpciones = (lista: string[], factor = 1, contexto: ContextoAporte = 'opcion'): Senal[] =>
    lista.map(buscar).filter((o): o is Opcion => !!o).map((o) => ({ opcion: o, factor, etiqueta: redactar(p, o), elegidaId: o.id, contexto }));

  if (p.variante === 'arquetipo' || p.variante === 'nicho' || p.variante === 'emociones') return [];
  if (p.variante === 'valores') return deOpciones(Object.keys(objeto(valor)));
  if (p.variante === 'raices') return deOpciones(ids(objeto(valor).chips));
  if (p.variante === 'siNo') {
    const o = objeto(valor);
    return [...deOpciones(ids(o.si)), ...deOpciones(ids(o.no), -(p.factorNo ?? 0.5), 'palabraNo')];
  }
  if (p.tipo === 'unica' && typeof valor === 'string') return deOpciones([valor]);
  if (p.tipo === 'multiple') return deOpciones(ids(valor));
  if (p.tipo === 'deslizador') {
    const valores = objeto(valor);
    const senales: Senal[] = [];
    for (const d of p.deslizadores ?? []) {
      const v = valores[d.id];
      if (typeof v !== 'number') continue;
      const f = (v - 4) / 3;
      if (f === 0) continue;
      const [elegido, contrario] = f > 0 ? [d.derecha, d.izquierda] : [d.izquierda, d.derecha];
      const etiqueta = redactar(p, elegido);
      senales.push({ opcion: elegido, factor: Math.abs(f), etiqueta, elegidaId: elegido.id, contexto: 'polo' });
      senales.push({ opcion: contrario, factor: -Math.abs(f), etiqueta, elegidaId: elegido.id, contexto: 'polo' });
    }
    return senales;
  }
  if (p.tipo === 'pares') {
    const valores = objeto(valor);
    return (p.deslizadores ?? []).flatMap((d) => {
      const lado = valores[d.id];
      if (lado !== 'izquierda' && lado !== 'derecha') return [];
      const o = d[lado];
      return [{ opcion: o, factor: 1, etiqueta: redactar(p, o), elegidaId: o.id, contexto: 'opcion' as const }];
    });
  }
  return [];
}

type Campo = 'personalidad' | 'arquetipos';
const efecto = (e: Efectos | undefined, campo: Campo, clave: string): number =>
  ((e?.[campo] as Record<string, number> | undefined)?.[clave]) ?? 0;

function sumaMejores(valores: number[], k: number): number {
  return valores.filter((x) => x > 0).sort((a, b) => b - a).slice(0, k).reduce((s, x) => s + x, 0);
}

/** Máximo positivo que una pregunta puede aportar a una dimensión o arquetipo, dadas sus reglas. */
export function maximoDePregunta(p: PreguntaApp, campo: Campo, clave: string): number {
  if (p.variante === 'arquetipo') return 0;
  const ops = p.opciones ?? [];
  const efectos = ops.map((o) => efecto(o.efectos, campo, clave));
  if (p.tipo === 'deslizador') {
    return (p.deslizadores ?? []).reduce((s, d) => s + Math.abs(efecto(d.derecha.efectos, campo, clave) - efecto(d.izquierda.efectos, campo, clave)), 0);
  }
  if (p.tipo === 'pares') {
    return (p.deslizadores ?? []).reduce((s, d) => s + Math.max(0, efecto(d.izquierda.efectos, campo, clave), efecto(d.derecha.efectos, campo, clave)), 0);
  }
  if (p.variante === 'siNo') {
    const k = p.maxSeleccion ?? 3;
    return sumaMejores(efectos, k) + sumaMejores(efectos.map((e) => -(p.factorNo ?? 0.5) * e), k);
  }
  if (p.tipo === 'unica') return Math.max(0, ...efectos);
  return sumaMejores(efectos, p.maxSeleccion ?? ops.length);
}

const recortar = (x: number) => Math.min(100, Math.max(0, x));

/**
 * Calcula personalidad (0 a 100, 50 = neutro) y arquetipos (0 a 100) a partir de las respuestas efectivas
 * (reales + supuestos del Exprés). Guarda cada aporte con su pregunta de origen.
 */
export function calcularPersonalidad(preguntas: PreguntaApp[], respuestas: Record<string, Respuesta>, cal: Calibrado = BRIEF): ResultadoPersonalidad {
  const pesoE4 = cal.v['personalidad.pesoE4'];
  const sumas = cero(DIMENSIONES), maximos = cero(DIMENSIONES);
  const sumasArq = cero(ARQUETIPOS), maximosArq = cero(ARQUETIPOS), e4 = cero(ARQUETIPOS);
  const aportesDimension = listas<Dimension, Aporte>(DIMENSIONES);
  const aportesArquetipo = listas<Arquetipo, Aporte>(ARQUETIPOS);
  let hayDatos = false;
  let principalE4: Arquetipo | null = null;

  for (const p of preguntas) {
    const r = respuestas[p.id];
    if (!r || r.noSeAun || !tieneValor(p, r.valor)) continue;
    hayDatos = true;

    if (p.variante === 'arquetipo') {
      const o = objeto(r.valor);
      const elecciones: [unknown, number, boolean][] = [[o.principal, PESO_PRINCIPAL_E4, true], [o.secundario, cal.v['personalidad.pesoSecundarioE4'], false]];
      for (const [id, peso, esPrincipal] of elecciones) {
        const op = p.opciones?.find((x) => x.id === id);
        if (!op || !(ARQUETIPOS as string[]).includes(op.id)) continue;
        const a = op.id as Arquetipo;
        e4[a] = Math.max(e4[a], peso);
        if (esPrincipal) principalE4 = a;
        aportesArquetipo[a].push({ preguntaId: p.id, opcionId: op.id, etiqueta: redactar(p, op), contexto: 'fraseDirecta', valor: pesoE4 * peso, supuesto: r.supuesto });
      }
      continue;
    }

    for (const d of DIMENSIONES) maximos[d] += maximoDePregunta(p, 'personalidad', d);
    for (const a of ARQUETIPOS) maximosArq[a] += maximoDePregunta(p, 'arquetipos', a);

    // Se netean las señales de una misma elección (p. ej. los dos polos de un deslizador sobre la misma dimensión).
    const netos = new Map<string, Aporte & { campo: Campo; clave: string }>();
    for (const s of senalesDePregunta(p, r.valor)) {
      const sumar = (campo: Campo, clave: string) => {
        const v = efecto(s.opcion.efectos, campo, clave) * s.factor;
        if (v === 0) return;
        const k = `${campo}|${clave}|${s.elegidaId}|${s.contexto}`;
        const previo = netos.get(k);
        if (previo) previo.valor += v;
        else netos.set(k, { campo, clave, preguntaId: p.id, opcionId: s.elegidaId, etiqueta: s.etiqueta, contexto: s.contexto, valor: v, supuesto: r.supuesto });
      };
      for (const d of DIMENSIONES) sumar('personalidad', d);
      for (const a of ARQUETIPOS) sumar('arquetipos', a);
    }
    for (const { campo, clave, ...aporte } of netos.values()) {
      if (Math.abs(aporte.valor) < 1e-9) continue;
      if (campo === 'personalidad') { sumas[clave as Dimension] += aporte.valor; aportesDimension[clave as Dimension].push(aporte); }
      else { sumasArq[clave as Arquetipo] += aporte.valor; aportesArquetipo[clave as Arquetipo].push(aporte); }
    }
  }

  const dimensiones = cero(DIMENSIONES);
  for (const d of DIMENSIONES) dimensiones[d] = maximos[d] > 0 ? recortar(50 + 50 * (sumas[d] / maximos[d])) : 50;

  const usaE4 = ARQUETIPOS.some((a) => e4[a] > 0);
  const indirectoNormalizado = cero(ARQUETIPOS), combinado = cero(ARQUETIPOS), arquetipos = cero(ARQUETIPOS);
  for (const a of ARQUETIPOS) {
    indirectoNormalizado[a] = maximosArq[a] > 0 ? sumasArq[a] / maximosArq[a] : 0;
    combinado[a] = usaE4 ? (pesoE4 * e4[a] + indirectoNormalizado[a]) / (pesoE4 + 1) : indirectoNormalizado[a];
    arquetipos[a] = recortar(100 * combinado[a]);
  }
  const orden = [...ARQUETIPOS].sort((a, b) =>
    combinado[b] - combinado[a] || e4[b] - e4[a] || (b === principalE4 ? 1 : 0) - (a === principalE4 ? 1 : 0) || indirectoNormalizado[b] - indirectoNormalizado[a]);
  const validos = orden.filter((a) => combinado[a] > 0);

  const porPeso = (x: Aporte, y: Aporte) => Math.abs(y.valor) - Math.abs(x.valor);
  for (const d of DIMENSIONES) aportesDimension[d].sort(porPeso);
  for (const a of ARQUETIPOS) aportesArquetipo[a].sort((x, y) => (y.contexto === 'fraseDirecta' ? 1 : 0) - (x.contexto === 'fraseDirecta' ? 1 : 0) || porPeso(x, y));

  return {
    dimensiones, arquetipos,
    principal: validos[0] ?? null,
    secundario: validos[1] ?? null,
    aportesDimension, aportesArquetipo,
    detalle: { sumas, maximos, indirectoNormalizado, combinado },
    hayDatos,
  };
}
