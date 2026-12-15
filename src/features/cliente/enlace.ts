// Enlace para que el cliente responda desde su celular, sin servidor: los datos viajan comprimidos después del #
// (el navegador no los manda al servidor). Ida: invitación con sector, nombre, trato, duración, etapa y consultor.
// Vuelta: las respuestas del cliente, sin fotos (solo sus colores), por WhatsApp o como archivo si el enlace queda largo.
import { NICHOS, PREGUNTAS, preguntaPorId } from '../../data';
import { estaRespondida, preguntasDelRecorrido, tieneValor } from '../../engine/recorrido';
import { APP_ID } from '../../store/importar';
import type { Duracion, Proyecto, ProyectoGuardado, Respuesta } from '../../types';

export const VERSION_ENLACE = 1;
/** Preguntas que contesta el consultor en Configuración; el cliente no las ve ni las devuelve. */
export const PREGUNTAS_CONFIGURACION = ['A1', 'A2', 'A3'];
/** Largo máximo del enlace de vuelta para mandarlo por WhatsApp; más largo, se ofrece como archivo. Valor inicial calibrable. */
export const MAX_ENLACE_WHATSAPP = 6000;
const MAX_TEXTO_CORTO = 120;
const MAX_TEXTO = 3000;
const MAX_ENTRADA = 200_000;
const MAX_DESCOMPRIMIDO = 1_000_000;

export interface Invitacion {
  /** Id del proyecto del consultor: así las respuestas vuelven a su proyecto. */
  id: string;
  nombre: string;
  sinNombre: boolean;
  nicho: string;
  etapa?: string;
  duracion: Duracion;
  trato: 'tu' | 'usted';
  consultor?: string;
}

export interface RespuestaCliente { valor: unknown; noSe?: true }

export interface Devolucion {
  id: string;
  nombre: string;
  nicho: string;
  etapa?: string;
  duracion: Duracion;
  trato: 'tu' | 'usted';
  enviado: string;
  respuestas: Record<string, RespuestaCliente>;
}

/** Las preguntas que ve el cliente: las del recorrido sin la configuración. */
export function preguntasDelCliente(p: Pick<Proyecto, 'duracion' | 'respuestas'>) {
  return preguntasDelRecorrido(p, PREGUNTAS).filter((x) => !PREGUNTAS_CONFIGURACION.includes(x.id));
}

export function avanceCliente(p: Pick<Proyecto, 'duracion' | 'respuestas'>): { respondidas: number; total: number } {
  const lista = preguntasDelCliente(p);
  return { respondidas: lista.filter((x) => estaRespondida(x, p.respuestas[x.id])).length, total: lista.length };
}

// ───────── Compresión ─────────
// Formato: una letra y los datos en base64url. «z» = deflate-raw (CompressionStream); «j» = JSON sin comprimir
// (navegadores sin CompressionStream). Se aceptan los dos al leer.

const aBase64Url = (bytes: Uint8Array) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const deBase64Url = (texto: string) => {
  const bin = atob(texto.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
};

async function leerFlujo(flujo: ReadableStream<Uint8Array>, maximo: number): Promise<Uint8Array> {
  const lector = flujo.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.length;
    if (total > maximo) { await lector.cancel(); throw new Error('demasiado grande'); }
    partes.push(value);
  }
  const salida = new Uint8Array(total);
  let i = 0;
  for (const p of partes) { salida.set(p, i); i += p.length; }
  return salida;
}

export async function comprimir(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  if (typeof CompressionStream === 'undefined') return `j${aBase64Url(bytes)}`;
  const flujo = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return `z${aBase64Url(await leerFlujo(flujo, Number.MAX_SAFE_INTEGER))}`;
}

export async function descomprimir(datos: string): Promise<string | null> {
  if (!datos || datos.length > MAX_ENTRADA || !/^[zj][A-Za-z0-9_-]+$/.test(datos)) return null;
  try {
    const bytes = deBase64Url(datos.slice(1));
    if (datos[0] === 'j') return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (typeof DecompressionStream === 'undefined') return null;
    const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new TextDecoder('utf-8', { fatal: true }).decode(await leerFlujo(flujo, MAX_DESCOMPRIMIDO));
  } catch {
    return null;
  }
}

async function leerJson(datos: string): Promise<Record<string, unknown> | null> {
  const texto = await descomprimir(datos);
  if (texto === null) return null;
  try {
    const v = JSON.parse(texto);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

// ───────── Valores ─────────

const CLAVES_PROHIBIDAS = new Set(['__proto__', 'constructor', 'prototype', 'miniatura', 'miniaturas']);

/**
 * Copia segura de un valor que llega por enlace: solo JSON, sin fotos ni datos incrustados (data:…),
 * textos de hasta 3000 caracteres, listas de hasta 60 elementos, objetos de hasta 40 claves y 5 niveles.
 */
export function limpiarValor(v: unknown, nivel = 0): unknown {
  if (v === null) return null;
  if (typeof v === 'string') return v.startsWith('data:') ? undefined : v.slice(0, MAX_TEXTO);
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean') return v;
  if (nivel >= 5) return undefined;
  if (Array.isArray(v)) return v.slice(0, 60).map((x) => limpiarValor(x, nivel + 1)).filter((x) => x !== undefined);
  if (typeof v === 'object') {
    const salida: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 40)) {
      if (CLAVES_PROHIBIDAS.has(k)) continue;
      const limpio = limpiarValor(x, nivel + 1);
      if (limpio !== undefined) salida[k] = limpio;
    }
    return salida;
  }
  return undefined;
}

const texto = (v: unknown, max = MAX_TEXTO_CORTO) => (typeof v === 'string' ? v.slice(0, max) : '');
const nichoValido = (v: unknown) => typeof v === 'string' && NICHOS.some((n) => n.id === v);
const etapaValida = (v: unknown): v is string => typeof v === 'string' && !!preguntaPorId.get('A3')?.opciones?.some((o) => o.id === v);
const leerDuracion = (v: unknown): Duracion => (v === 'completo' ? 'completo' : 'expres');
const leerTrato = (v: unknown): 'tu' | 'usted' => (v === 'usted' ? 'usted' : 'tu');
const versionValida = (d: Record<string, unknown>, tipo: string) =>
  d.app === APP_ID && d.tipo === tipo && typeof d.v === 'number' && d.v <= VERSION_ENLACE && typeof d.id === 'string' && d.id.length > 0 && d.id.length <= 100;

// ───────── Invitación ─────────

export function codificarInvitacion(inv: Invitacion): Promise<string> {
  return comprimir(JSON.stringify({ app: APP_ID, tipo: 'invitacion', v: VERSION_ENLACE, ...inv }));
}

export async function leerInvitacion(datos: string): Promise<Invitacion | null> {
  const d = await leerJson(datos);
  if (!d || !versionValida(d, 'invitacion') || !nichoValido(d.nicho)) return null;
  const consultor = texto(d.consultor).trim();
  return {
    id: d.id as string,
    nombre: texto(d.nombre),
    sinNombre: d.sinNombre === true,
    nicho: d.nicho as string,
    ...(etapaValida(d.etapa) ? { etapa: d.etapa } : {}),
    duracion: leerDuracion(d.duracion),
    trato: leerTrato(d.trato),
    ...(consultor ? { consultor } : {}),
  };
}

export async function enlaceInvitacion(base: string, inv: Invitacion): Promise<string> {
  return `${base}#/cliente/${await codificarInvitacion(inv)}`;
}

// ───────── Devolución ─────────

/** Lo que el cliente devuelve: sus respuestas sin la configuración y sin fotos (las imágenes viajan solo como sus colores). */
export function respuestasParaEnviar(p: ProyectoGuardado): Record<string, RespuestaCliente> {
  const salida: Record<string, RespuestaCliente> = {};
  for (const [pid, r] of Object.entries(p.respuestas)) {
    if (PREGUNTAS_CONFIGURACION.includes(pid) || !preguntaPorId.has(pid)) continue;
    const valor = limpiarValor(r.valor);
    if (r.noSeAun) salida[pid] = { valor: valor ?? null, noSe: true };
    else if (valor !== undefined) salida[pid] = { valor };
  }
  return salida;
}

export function codificarDevolucion(dev: Devolucion): Promise<string> {
  return comprimir(JSON.stringify({ app: APP_ID, tipo: 'respuestas', v: VERSION_ENLACE, ...dev }));
}

export async function leerDevolucion(datos: string): Promise<Devolucion | null> {
  const d = await leerJson(datos);
  if (!d || !versionValida(d, 'respuestas') || !nichoValido(d.nicho) || !d.respuestas || typeof d.respuestas !== 'object' || Array.isArray(d.respuestas)) return null;
  const respuestas: Record<string, RespuestaCliente> = {};
  for (const [pid, r] of Object.entries(d.respuestas as Record<string, unknown>)) {
    if (PREGUNTAS_CONFIGURACION.includes(pid) || !preguntaPorId.has(pid) || !r || typeof r !== 'object') continue;
    const x = r as Record<string, unknown>;
    const valor = limpiarValor(x.valor);
    if (x.noSe === true) respuestas[pid] = { valor: valor ?? null, noSe: true };
    else if (valor !== undefined) respuestas[pid] = { valor };
  }
  const enviado = typeof d.enviado === 'string' && !Number.isNaN(Date.parse(d.enviado)) ? new Date(d.enviado).toISOString() : new Date().toISOString();
  return {
    id: d.id as string,
    nombre: texto(d.nombre),
    nicho: d.nicho as string,
    ...(etapaValida(d.etapa) ? { etapa: d.etapa } : {}),
    duracion: leerDuracion(d.duracion),
    trato: leerTrato(d.trato),
    enviado,
    respuestas,
  };
}

export async function enlaceDevolucion(base: string, dev: Devolucion): Promise<string> {
  return `${base}#/respuestas/${await codificarDevolucion(dev)}`;
}

/** Archivo de respaldo para cuando el enlace de vuelta es demasiado largo: «Importar» lo reconoce. */
export function archivoRespuestas(datos: string): string {
  return JSON.stringify({ app: APP_ID, tipo: 'respuestasCliente', v: VERSION_ENLACE, datos });
}

export const urlWhatsApp = (mensaje: string) => `https://wa.me/?text=${encodeURIComponent(mensaje)}`;

/** Dirección de la app sin la parte después del #, para armar enlaces. */
export const baseActual = () => (typeof location === 'undefined' ? '' : `${location.origin}${location.pathname}`);

// ───────── Mezcla con el proyecto del consultor ─────────

const esReal = (pid: string, valor: unknown, noSe?: boolean) => {
  const p = preguntaPorId.get(pid);
  return !!p && !noSe && tieneValor(p, valor);
};
const iguales = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Preguntas donde el proyecto ya tiene una respuesta real distinta de la del cliente. */
export function conflictosDe(p: ProyectoGuardado, dev: Devolucion): string[] {
  return Object.entries(dev.respuestas)
    .filter(([pid, rc]) => {
      const actual = p.respuestas[pid];
      return esReal(pid, rc.valor, rc.noSe) && actual && esReal(pid, actual.valor, actual.noSeAun) && !iguales(actual.valor, rc.valor);
    })
    .map(([pid]) => pid);
}

export type ModoMezcla = 'faltantes' | 'reemplazar';
export interface ResumenMezcla { agregadas: number; reemplazadas: number; conservadas: number; sinCambios: number; pendientes: number }

/**
 * «faltantes»: solo entra lo que el proyecto no tiene. «reemplazar»: lo del cliente gana donde hay conflicto.
 * Un «Aún no lo sé» del cliente solo entra si el proyecto no tenía nada. Las respuestas que quedan del cliente se marcan.
 */
export function mezclarRespuestas(p: ProyectoGuardado, dev: Devolucion, modo: ModoMezcla, ahora: Date) {
  const iso = ahora.toISOString();
  const respuestas: Record<string, Respuesta> = { ...p.respuestas };
  const marcadas = new Set(p.deCliente ?? []);
  const resumen: ResumenMezcla = { agregadas: 0, reemplazadas: 0, conservadas: 0, sinCambios: 0, pendientes: 0 };
  for (const [pid, rc] of Object.entries(dev.respuestas)) {
    const actual = p.respuestas[pid];
    if (!esReal(pid, rc.valor, rc.noSe)) {
      if (!actual) { respuestas[pid] = { preguntaId: pid, valor: rc.valor ?? null, noSeAun: true, actualizada: iso }; resumen.pendientes += 1; }
      continue;
    }
    const nueva: Respuesta = { preguntaId: pid, valor: rc.valor, actualizada: iso };
    if (!actual || !esReal(pid, actual.valor, actual.noSeAun)) { respuestas[pid] = nueva; marcadas.add(pid); resumen.agregadas += 1; }
    else if (iguales(actual.valor, rc.valor)) { marcadas.add(pid); resumen.sinCambios += 1; }
    else if (modo === 'reemplazar') { respuestas[pid] = nueva; marcadas.add(pid); resumen.reemplazadas += 1; }
    else resumen.conservadas += 1;
  }
  return { respuestas, deCliente: [...marcadas].sort(), resumen };
}
