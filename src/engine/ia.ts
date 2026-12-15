// IA opcional (Fase 3, bloque 4): arma el pedido de un texto de marca, lee la respuesta (de la API o pegada a mano)
// y revisa cada propuesta antes de mostrarla: trato, largo, cifras y promesas que no salen de las respuestas.
// Lógica pura: la llamada a la API vive en features/ia/cliente.ts.
import { DIMENSIONES_DEF, IA, arquetipoPorId, nichoPorId, preguntaPorId } from '../data';
import { valorDe } from './recorrido';
import { datosDeMarca, MAX_BIO, MAX_PALABRAS_ESLOGAN, PALABRAS_POR_SEGUNDO, segundosDePitch, type DatosMarca } from './voice';
import type { Arquetipo, ClaveTexto, Dimension, RegistroVoz, Respuesta, Trato, ValorCompetidores, ValorValores } from '../types';

export type TipoTextoIA = keyof typeof IA.textos;
/** Lo que se puede pedir: un texto de marca o ideas de nombre (para la marca que aún no lo tiene). */
export type ClaveIA = ClaveTexto | 'nombre';
export type IdModelo = 'opus' | 'haiku';
export interface ModeloIA { id: IdModelo; modelo: string; nombre: string; respaldoAutomatico: boolean }
export const MODELOS = IA.modelos as ModeloIA[];
export const modeloPorId = (id: IdModelo | undefined): ModeloIA => MODELOS.find((m) => m.id === id) ?? MODELOS[0];

interface DefTexto { nombre: string; pide: string; maxCaracteres?: number; maxPalabras?: number; maxSegundos?: number; opciones?: number }
const TEXTOS = IA.textos as Record<TipoTextoIA, DefTexto>;

/** Qué se puede pedir a la IA: ideas de nombre, la plataforma, los cinco eslóganes y los textos de ejemplo (no los prompts del logo). */
export function tipoDeClave(clave: ClaveIA): TipoTextoIA | null {
  if (/^eslogan\d$/.test(clave)) return 'eslogan';
  return clave in TEXTOS ? (clave as TipoTextoIA) : null;
}

/** Los largos del brief (eslogan y bio) mandan sobre el JSON. */
export function limiteDe(tipo: TipoTextoIA): DefTexto {
  const d = TEXTOS[tipo];
  if (tipo === 'eslogan') return { ...d, maxPalabras: MAX_PALABRAS_ESLOGAN };
  if (tipo === 'bio') return { ...d, maxCaracteres: MAX_BIO };
  return d;
}

// ───────── Pedido ─────────

export interface ContextoPedido {
  clave: ClaveIA;
  nombre: string;
  sector: string;
  datos: DatosMarca;
  valores: string[];
  dimensiones: string[];
  arquetipos: { principal?: string; secundario?: string };
  voz: { trato: Trato; registro: RegistroVoz; rasgos: string[]; palabrasSi: string[]; palabrasNo: string[] };
  /** Nombres de la competencia (D1): una idea de nombre no debe parecerse a ninguno. */
  competidores: string[];
  /** La versión de plantilla de ese texto (vacía para las ideas de nombre: la app no inventa nombres). */
  plantilla: string;
  eslogan?: string;
}

interface DatosProyecto { nombre: string; nicho: string; efectivas: Record<string, Respuesta> }
interface DatosAnalisis {
  personalidad: { dimensiones: Record<Dimension, number>; principal: Arquetipo | null; secundario: Arquetipo | null };
  voz: { perfil: { trato: Trato; rasgos: string[]; palabrasSi: string[]; palabrasNo: string[] }; registro: RegistroVoz; esloganes: { texto: string }[] };
}

/** Reúne lo que necesita el pedido desde el proyecto y su análisis. Nada de fotos, colores ni datos de contacto. */
export function contextoDePedido(p: DatosProyecto, a: DatosAnalisis, clave: ClaveIA, plantilla: string, esloganElegido = 0, mostrarPasion = true): ContextoPedido {
  const b5 = preguntaPorId.get('B5');
  // B5: { valor: "cómo se nota" }. La frase va entre paréntesis porque es lo más concreto que dio la persona.
  const crudo = valorDe(p.efectivas, 'B5');
  const b5Valores = crudo && typeof crudo === 'object' && !Array.isArray(crudo) ? (crudo as ValorValores) : {};
  const valores = Object.entries(b5Valores).flatMap(([id, frase]) => {
    const etiqueta = b5?.opciones?.find((o) => o.id === id)?.etiqueta;
    if (!etiqueta) return [];
    const f = typeof frase === 'string' ? frase.trim() : '';
    return [f ? `${etiqueta} (${f})` : etiqueta];
  });
  const dims = DIMENSIONES_DEF.filter((d) => d.id !== 'pasion' || mostrarPasion)
    .map((d) => ({ nombre: d.nombre, valor: a.personalidad.dimensiones[d.id as Dimension] ?? 0 }))
    .sort((x, y) => y.valor - x.valor).slice(0, 2).map((d) => d.nombre);
  const esloganes = a.voz.esloganes;
  const d1 = valorDe(p.efectivas, 'D1') as Partial<ValorCompetidores> | undefined;
  const competidores = (Array.isArray(d1?.competidores) ? d1.competidores : []).map((c) => (typeof c?.nombre === 'string' ? c.nombre.trim() : '')).filter(Boolean);
  return {
    clave,
    nombre: p.nombre.trim(),
    sector: nichoPorId.get(p.nicho)?.nombre ?? '',
    datos: datosDeMarca(p.efectivas, p.nombre, p.nicho),
    valores,
    dimensiones: dims,
    arquetipos: {
      principal: a.personalidad.principal ? arquetipoPorId.get(a.personalidad.principal)?.nombre : undefined,
      secundario: a.personalidad.secundario ? arquetipoPorId.get(a.personalidad.secundario)?.nombre : undefined,
    },
    voz: { trato: a.voz.perfil.trato, registro: a.voz.registro, rasgos: a.voz.perfil.rasgos, palabrasSi: a.voz.perfil.palabrasSi, palabrasNo: a.voz.perfil.palabrasNo },
    competidores,
    plantilla,
    eslogan: esloganes.length ? esloganes[Math.min(Math.max(esloganElegido, 0), esloganes.length - 1)]?.texto : undefined,
  };
}

const E = IA.etiquetas;
const poner = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

function largoEnTexto(d: DefTexto): string {
  const partes = [
    d.maxPalabras ? poner(E.palabras, { n: d.maxPalabras }) : '',
    d.maxSegundos ? poner(E.segundos, { n: d.maxSegundos, palabras: Math.round(d.maxSegundos * PALABRAS_POR_SEGUNDO) }) : '',
    d.maxCaracteres ? poner(E.caracteres, { n: d.maxCaracteres }) : '',
  ].filter(Boolean);
  return partes.join(` ${E.y} `);
}

export interface Pedido {
  tipo: TipoTextoIA;
  sistema: string;
  usuario: string;
  /** Para la ruta sin clave: todo en un solo texto para copiar. */
  completo: string;
  opciones: number;
}

export function armarPedido(ctx: ContextoPedido): Pedido {
  const tipo = tipoDeClave(ctx.clave);
  if (!tipo) throw new Error(`El texto ${ctx.clave} no se pide a la IA`);
  const d = limiteDe(tipo);
  const opciones = d.opciones ?? IA.opciones;
  const lista = (xs: string[]) => xs.filter(Boolean).join(', ');
  const datos = Object.entries(IA.datos as Record<string, string>)
    .filter(([k]) => ctx.datos[k])
    .map(([k, etiqueta]) => `- ${etiqueta}: ${ctx.datos[k]}`);
  const lineas = [
    `${E.texto}: ${d.nombre}. ${d.pide}`,
    `${E.opciones}: ${opciones}, ${E.distintas}.`,
    `${E.largo}: ${largoEnTexto(d)}.`,
    // Un nombre no le habla a nadie: sin trato.
    tipo === 'nombre' ? '' : `${E.trato}: ${(IA.tratos as Record<Trato, string>)[ctx.voz.trato]}.`,
    `${E.registro}: ${(IA.registros as Record<RegistroVoz, string>)[ctx.voz.registro]}.`,
    '',
    `${E.marca}: ${ctx.nombre || E.sinNombre}`,
    ctx.sector && `${E.sector}: ${ctx.sector}`,
    datos.length ? `${E.datos}:\n${datos.join('\n')}` : '',
    ctx.valores.length ? `${E.valores}: ${lista(ctx.valores)}` : '',
    ctx.dimensiones.length ? `${E.personalidad}: ${lista(ctx.dimensiones)}` : '',
    ctx.arquetipos.principal ? `${E.personajes}: ${ctx.arquetipos.principal} (${E.principal})${ctx.arquetipos.secundario ? `, ${ctx.arquetipos.secundario} (${E.secundario})` : ''}` : '',
    ctx.voz.rasgos.length ? `${E.rasgos}: ${lista(ctx.voz.rasgos)}` : '',
    ctx.voz.palabrasSi.length ? `${E.palabrasSi}: ${lista(ctx.voz.palabrasSi)}` : '',
    ctx.voz.palabrasNo.length ? `${E.palabrasNo}: ${lista(ctx.voz.palabrasNo)}` : '',
    ctx.eslogan && tipo !== 'eslogan' ? `${E.eslogan}: ${ctx.eslogan}` : '',
    '',
    ctx.plantilla ? `${E.plantilla}: «${ctx.plantilla}»` : '',
  ];
  const usuario = lineas.filter((l, i, arr) => l !== '' || (arr[i - 1] !== '' && i > 0)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const sistema = IA.sistema.join('\n');
  return { tipo, sistema, usuario, completo: `${sistema}\n\n${usuario}`, opciones };
}

// ───────── Respuesta ─────────

const COMILLAS = /^[«"“”'‘’]+|[»"“”'‘’]+$/g;
const limpiarOpcion = (s: string) => s.trim().replace(COMILLAS, '').trim().slice(0, 2000);

/** Saca las opciones de lo que respondió la IA: JSON {"opciones": [...]}, una lista JSON o, si no, una por línea. */
export function leerRespuesta(texto: string): string[] {
  const sinBloque = texto.replace(/```(?:json)?/gi, '').trim();
  const desde = (v: unknown): string[] | null => {
    const lista = Array.isArray(v) ? v : v && typeof v === 'object' && Array.isArray((v as { opciones?: unknown }).opciones) ? (v as { opciones: unknown[] }).opciones : null;
    return lista ? lista.filter((x): x is string => typeof x === 'string') : null;
  };
  let opciones: string[] | null = null;
  for (const [a, b] of [['{', '}'], ['[', ']']] as const) {
    const i = sinBloque.indexOf(a), j = sinBloque.lastIndexOf(b);
    if (opciones || i < 0 || j <= i) continue;
    try { opciones = desde(JSON.parse(sinBloque.slice(i, j + 1))); } catch { /* no era JSON */ }
  }
  opciones ??= sinBloque.split(/\n+/).map((l) => l.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, ''));
  return [...new Set(opciones.map(limpiarOpcion).filter(Boolean))].slice(0, IA.maxOpcionesLeidas);
}

// ───────── Revisión ─────────

export type Problema =
  | { tipo: 'vacio' }
  | { tipo: 'palabras' | 'caracteres' | 'segundos'; n: number; max: number }
  | { tipo: 'trato'; palabra: string }
  | { tipo: 'cifra'; cifra: string }
  | { tipo: 'promesa'; palabra: string }
  | { tipo: 'competidor'; nombre: string };

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const buscarPalabra = (texto: string, palabra: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])(${escapar(palabra)})(?=[^\\p{L}\\p{N}]|$)`, 'iu').exec(texto)?.[2];

/** La primera, en el orden del texto, de las palabras dadas que aparezca como palabra completa. */
function primeraEnTexto(texto: string, palabras: string[]): string | undefined {
  if (!palabras.length) return undefined;
  const m = new RegExp(`(^|[^\\p{L}\\p{N}])(${palabras.map(escapar).join('|')})(?=[^\\p{L}\\p{N}]|$)`, 'iu').exec(texto);
  return m?.[2];
}

/** Las palabras que delatan otro trato: las de los demás tratos que no caben también en este. */
export function marcasAjenas(trato: Trato): string[] {
  const marcas = IA.marcasTrato as Record<Trato, string[]>;
  const propias = new Set(marcas[trato]);
  return [...new Set((['tu', 'usted', 'vos'] as Trato[]).filter((x) => x !== trato).flatMap((x) => marcas[x]))].filter((m) => !propias.has(m));
}

/** Todo lo que escribió la persona: las cifras y promesas que aparezcan aquí no cuentan como inventadas. */
export function fuenteDe(ctx: ContextoPedido): string {
  return [ctx.nombre, ctx.sector, ...Object.values(ctx.datos), ...ctx.valores, ...ctx.voz.palabrasSi, ctx.plantilla, ctx.eslogan ?? ''].join(' \n ').toLowerCase();
}

const palabras = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function revisarPropuesta(texto: string, ctx: ContextoPedido): Problema[] {
  const tipo = tipoDeClave(ctx.clave);
  const limpio = texto.trim();
  if (!limpio) return [{ tipo: 'vacio' }];
  const problemas: Problema[] = [];
  const d = tipo ? limiteDe(tipo) : undefined;
  if (d?.maxPalabras && palabras(limpio) > d.maxPalabras) problemas.push({ tipo: 'palabras', n: palabras(limpio), max: d.maxPalabras });
  if (d?.maxCaracteres && [...limpio].length > d.maxCaracteres) problemas.push({ tipo: 'caracteres', n: [...limpio].length, max: d.maxCaracteres });
  if (d?.maxSegundos && segundosDePitch(limpio) > d.maxSegundos) problemas.push({ tipo: 'segundos', n: segundosDePitch(limpio), max: d.maxSegundos });
  const ajena = tipo === 'nombre' ? undefined : primeraEnTexto(limpio, marcasAjenas(ctx.voz.trato));
  if (ajena) problemas.push({ tipo: 'trato', palabra: ajena });
  const competidor = tipo === 'nombre' ? parecidoA(limpio, ctx.competidores) : undefined;
  if (competidor) problemas.push({ tipo: 'competidor', nombre: competidor });
  const fuente = fuenteDe(ctx);
  const cifra = [...limpio.matchAll(/\d+(?:[.,]\d+)*/g)].map((m) => m[0]).find((c) => !fuente.includes(c.toLowerCase()));
  if (cifra) problemas.push({ tipo: 'cifra', cifra });
  const promesa = primeraEnTexto(limpio, (IA.promesas as string[]).filter((p) => !buscarPalabra(fuente, p)));
  if (promesa) problemas.push({ tipo: 'promesa', palabra: promesa });
  return problemas;
}

/** Sin tildes, mayúsculas, espacios ni signos: «Café Origen» y «cafeorigen» son lo mismo. */
const compacto = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** El competidor cuyo nombre contiene a la idea o está contenido en ella (desde 3 letras). */
function parecidoA(nombre: string, competidores: string[]): string | undefined {
  const n = compacto(nombre);
  if (n.length < 3) return undefined;
  return competidores.find((c) => { const k = compacto(c); return k.length >= 3 && (n.includes(k) || k.includes(n)); });
}

export interface Propuesta { texto: string; problemas: Problema[] }

/** Lee la respuesta y revisa cada opción. */
export function propuestasDe(respuesta: string, ctx: ContextoPedido): Propuesta[] {
  return leerRespuesta(respuesta).map((texto) => ({ texto, problemas: revisarPropuesta(texto, ctx) }));
}
