// Calibración de los motores (Fase 3, bloque 3): los valores iniciales del brief y de la app, que el consultor ajusta
// desde Modo Estudio para toda la biblioteca. Se guardan solo las diferencias. Sin diferencias, los motores reciben
// exactamente los mismos datos y números de siempre (tests/calibracion.test.ts lo comprueba con 120 proyectos).
// No se calibran el 4.5:1 de WCAG ni los HEX de las 14 familias.
import { ARQUETIPOS_DEF, CALIBRACION, DIMENSIONES_DEF, EMOCIONES, PALETAS, PREGUNTAS, arquetipoPorId, emocionPorId, preguntaPorId } from '../data';
import type { Arquetipo, Efectos, Opcion, PreguntaApp, PuntoMapa } from '../types';

export const CLAVES = [
  'personalidad.pesoE4', 'personalidad.pesoSecundarioE4', 'personalidad.factorNo',
  'objetivo.pesoE', 'objetivo.pesoP', 'objetivo.pesoA', 'objetivo.pesoN', 'objetivo.pesoNEncajar', 'objetivo.pesoNDestacar',
  'objetivo.factorNGenerico', 'objetivo.pesoArqPrincipal', 'objetivo.cromaPartida',
  'puntaje.bonoNicho', 'puntaje.penalizacionF2', 'puntaje.vetadoPrincipal', 'puntaje.vetadoOtro', 'puntaje.pesoCroma',
  'f2.baratoCroma', 'f2.baratoY', 'f2.frioX', 'f2.infantilY', 'f2.infantilCroma', 'f2.aburridoCroma', 'f2.agresivoCroma', 'f2.agresivoY',
  'f2.anticuadoX', 'f2.anticuadoY', 'f2.pretenciosoY', 'f2.pretenciosoCroma',
  'adaptacion.tonoDiferencia', 'adaptacion.destacarDesde', 'adaptacion.umbralFavorito', 'adaptacion.ajusteCroma', 'adaptacion.ajusteL',
  'adaptacion.cromaAtrevida', 'adaptacion.cromaNeutroMin', 'adaptacion.cromaNeutroMax', 'adaptacion.limiteLPrincipal',
  'contradicciones.alto', 'contradicciones.bajo', 'color.parecido',
] as const;
export type ClaveParametro = (typeof CLAVES)[number];
export type Valores = Record<ClaveParametro, number>;

export type GrupoParametro = 'personalidad' | 'objetivo' | 'puntaje' | 'f2' | 'adaptacion' | 'contradicciones' | 'emociones' | 'arquetipos' | 'efectos';
export const GRUPOS: GrupoParametro[] = ['personalidad', 'objetivo', 'puntaje', 'f2', 'adaptacion', 'contradicciones', 'emociones', 'arquetipos', 'efectos'];
export type Origen = 'brief' | 'app';
export type Eje = 'x' | 'y' | 'croma';
export type CampoEfecto = 'personalidad' | 'arquetipos' | 'mapa' | 'bonusFamilias';

export type Destino =
  | { tipo: 'valor' }
  | { tipo: 'punto'; de: 'emocion' | 'arquetipo'; id: string; eje: Eje }
  | { tipo: 'efecto'; pregunta: string; opcion: string; campo: CampoEfecto; clave: string };

export interface Parametro {
  clave: string;
  grupo: GrupoParametro;
  inicial: number;
  min: number;
  max: number;
  paso: number;
  origen: Origen;
  destino: Destino;
}

/** Lo que se guarda, se respalda y se exporta: solo los valores que difieren del inicial. */
export interface Calibracion { valores: Record<string, number> }
export const SIN_CALIBRAR: Calibracion = { valores: {} };

// ───────── Catálogo ─────────

interface Rango { min: number; max: number; paso: number }
const RANGOS_EFECTO = CALIBRACION.efectos.rangos as Record<CampoEfecto, Rango>;
const EJES: Eje[] = ['x', 'y', 'croma'];

/** Opciones y polos de una pregunta: todo lo que puede llevar efectos. */
export function opcionesConEfectos(p: PreguntaApp): Opcion[] {
  return [...(p.opciones ?? []), ...(p.deslizadores ?? []).flatMap((d) => [d.izquierda, d.derecha])];
}

/** Una respuesta con efectos: opción o polo de deslizador. Sus campos son los valores que se pueden calibrar. */
export interface SenalCalibrable { id: string; pregunta: string; opcion: Opcion; origen: Origen; campos: Parametro[] }

function construir(): { parametros: Parametro[]; senales: SenalCalibrable[] } {
  type Fila = Omit<Parametro, 'inicial' | 'destino'> & { valor: number };
  const parametros: Parametro[] = (CALIBRACION.parametros as Fila[]).map((p) => ({
    clave: p.clave, grupo: p.grupo as GrupoParametro, inicial: p.valor, min: p.min, max: p.max, paso: p.paso, origen: p.origen as Origen, destino: { tipo: 'valor' },
  }));
  const coordenadas = CALIBRACION.coordenadas as Record<Eje, Rango>;
  const puntos = [
    ...EMOCIONES.map((e) => ({ de: 'emocion' as const, id: e.id, punto: e.punto })),
    ...ARQUETIPOS_DEF.map((a) => ({ de: 'arquetipo' as const, id: a.id, punto: a.punto })),
  ];
  for (const { de, id, punto } of puntos) {
    for (const eje of EJES) {
      parametros.push({ clave: `${de}.${id}.${eje}`, grupo: de === 'emocion' ? 'emociones' : 'arquetipos', inicial: punto[eje], ...coordenadas[eje], origen: 'brief', destino: { tipo: 'punto', de, id, eje } });
    }
  }
  const dims = DIMENSIONES_DEF.map((d) => d.id as string);
  const arqs = ARQUETIPOS_DEF.map((a) => a.id as string);
  const delBrief = new Set(CALIBRACION.efectos.delBrief);
  const senales: SenalCalibrable[] = [];
  for (const pid of CALIBRACION.efectos.preguntas) {
    const p = preguntaPorId.get(pid);
    if (!p) continue;
    const opciones = opcionesConEfectos(p);
    const usa = (campo: CampoEfecto) => opciones.some((o) => o.efectos?.[campo] && Object.keys(o.efectos[campo]!).length > 0);
    const campos: [CampoEfecto, string[]][] = [];
    if (usa('personalidad')) campos.push(['personalidad', dims]);
    if (usa('arquetipos')) campos.push(['arquetipos', arqs]);
    if (CALIBRACION.efectos.conMapa.includes(pid)) campos.push(['mapa', EJES]);
    if (CALIBRACION.efectos.conBonusFamilias.includes(pid)) campos.push(['bonusFamilias', PALETAS.map((f) => f.id)]);
    for (const o of opciones) {
      const origen: Origen = delBrief.has(pid) || delBrief.has(`${pid}.${o.id}`) ? 'brief' : 'app';
      const lista: Parametro[] = [];
      for (const [campo, claves] of campos) {
        for (const clave of claves) {
          const inicial = (o.efectos?.[campo] as Record<string, number> | undefined)?.[clave] ?? 0;
          lista.push({ clave: `efecto.${pid}.${o.id}.${campo}.${clave}`, grupo: 'efectos', inicial, ...RANGOS_EFECTO[campo], origen, destino: { tipo: 'efecto', pregunta: pid, opcion: o.id, campo, clave } });
        }
      }
      parametros.push(...lista);
      senales.push({ id: `${pid}.${o.id}`, pregunta: pid, opcion: o, origen, campos: lista });
    }
  }
  return { parametros, senales };
}

const CATALOGO = construir();
export const PARAMETROS: Parametro[] = CATALOGO.parametros;
export const SENALES: SenalCalibrable[] = CATALOGO.senales;
export const parametroPorClave = new Map(PARAMETROS.map((p) => [p.clave, p]));

// ───────── Validación ─────────

const enRango = (p: Parametro, v: number) => Math.min(p.max, Math.max(p.min, v));

/** Deja solo claves conocidas con números dentro de su rango y distintos del inicial. Cuenta lo que descarta. */
export function limpiarCalibracion(datos: unknown): { calibracion: Calibracion; descartados: number } {
  const crudo = datos && typeof datos === 'object' ? (datos as { valores?: unknown }).valores : undefined;
  const valores: Record<string, number> = {};
  let descartados = 0;
  if (crudo && typeof crudo === 'object' && !Array.isArray(crudo)) {
    for (const [clave, v] of Object.entries(crudo)) {
      const p = parametroPorClave.get(clave);
      if (!p || typeof v !== 'number' || !Number.isFinite(v) || v < p.min || v > p.max) { descartados++; continue; }
      if (v !== p.inicial) valores[clave] = v;
    }
  }
  return { calibracion: { valores }, descartados };
}

/** Cambia un valor: fuera de rango se recorta; igual al inicial, se borra. Devuelve una calibración nueva. */
export function conValor(c: Calibracion, clave: string, valor: number | null): Calibracion {
  const p = parametroPorClave.get(clave);
  if (!p) return c;
  const valores = { ...c.valores };
  if (valor === null || !Number.isFinite(valor) || enRango(p, valor) === p.inicial) delete valores[clave];
  else valores[clave] = enRango(p, valor);
  return { valores };
}

export const valorActual = (c: Calibracion, clave: string): number => c.valores[clave] ?? parametroPorClave.get(clave)?.inicial ?? 0;

// ───────── Resolución: lo que leen los motores ─────────

export interface Calibrado {
  v: Valores;
  /** Las preguntas con los efectos calibrados (las mismas de siempre si no hay cambios). */
  preguntas: PreguntaApp[];
  pregunta: (id: string) => PreguntaApp | undefined;
  puntoEmocion: (id: string) => PuntoMapa | undefined;
  puntoArquetipo: (id: string) => PuntoMapa | undefined;
  /** Cuántos valores difieren del inicial. */
  cambios: number;
}

const valoresIniciales = Object.fromEntries(PARAMETROS.filter((p) => p.destino.tipo === 'valor').map((p) => [p.clave, p.inicial])) as Valores;

/** Los valores iniciales, con los datos tal cual. Es lo que usan los motores si no se les pasa otra cosa. */
export const BRIEF: Calibrado = {
  v: valoresIniciales,
  preguntas: PREGUNTAS,
  pregunta: (id) => preguntaPorId.get(id),
  puntoEmocion: (id) => emocionPorId.get(id)?.punto,
  puntoArquetipo: (id) => arquetipoPorId.get(id as Arquetipo)?.punto,
  cambios: 0,
};

const cache = new WeakMap<Calibracion, Calibrado>();

export function resolver(c: Calibracion | undefined): Calibrado {
  if (!c) return BRIEF;
  const guardado = cache.get(c);
  if (guardado) return guardado;
  const { calibracion } = limpiarCalibracion(c);
  const entradas = Object.entries(calibracion.valores);
  if (entradas.length === 0) { cache.set(c, BRIEF); return BRIEF; }

  const v = { ...valoresIniciales };
  const puntos = new Map<string, PuntoMapa>();
  const clones = new Map<string, PreguntaApp>();
  const clon = (id: string) => {
    if (!clones.has(id)) clones.set(id, structuredClone(preguntaPorId.get(id)!));
    return clones.get(id)!;
  };
  for (const [clave, valor] of entradas) {
    const p = parametroPorClave.get(clave)!;
    const d = p.destino;
    if (d.tipo === 'valor') v[clave as ClaveParametro] = valor;
    else if (d.tipo === 'punto') {
      const k = `${d.de}.${d.id}`;
      const base = puntos.get(k) ?? { ...(d.de === 'emocion' ? emocionPorId.get(d.id)!.punto : arquetipoPorId.get(d.id as Arquetipo)!.punto) };
      puntos.set(k, { ...base, [d.eje]: valor });
    } else {
      const o = opcionesConEfectos(clon(d.pregunta)).find((x) => x.id === d.opcion);
      if (!o) continue;
      const efectos: Efectos = (o.efectos ??= {});
      const campo = ((efectos[d.campo] as Record<string, number> | undefined) ??= {}) as Record<string, number>;
      campo[d.clave] = valor;
    }
  }
  // "NUNCA" de E3: el factor vive en la pregunta.
  if (v['personalidad.factorNo'] !== valoresIniciales['personalidad.factorNo']) {
    for (const q of PREGUNTAS) if (q.factorNo !== undefined) clon(q.id).factorNo = v['personalidad.factorNo'];
  }
  const preguntas = clones.size ? PREGUNTAS.map((q) => clones.get(q.id) ?? q) : PREGUNTAS;
  const porId = clones.size ? new Map(preguntas.map((q) => [q.id, q])) : preguntaPorId;
  const resuelto: Calibrado = {
    v,
    preguntas,
    pregunta: (id) => porId.get(id),
    puntoEmocion: (id) => puntos.get(`emocion.${id}`) ?? emocionPorId.get(id)?.punto,
    puntoArquetipo: (id) => puntos.get(`arquetipo.${id}`) ?? arquetipoPorId.get(id as Arquetipo)?.punto,
    cambios: entradas.length,
  };
  cache.set(c, resuelto);
  return resuelto;
}

// ───────── Archivo ─────────

export const TIPO_ARCHIVO_CALIBRACION = 'calibracion';
