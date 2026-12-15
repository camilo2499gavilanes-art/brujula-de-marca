// Exportar e importar proyectos en JSON. Lógica pura: la usa el store y la prueban los tests.
import { limpiarCalibracion, type Calibracion } from '../engine/calibracion';
import { VERSION_ESQUEMA, type ClaveTexto, type Duracion, type EdicionPropuesta, type Estrategia, type Modo, type ProyectoGuardado, type PuntoMapa, type Respuesta, type Rol } from '../types';
import { normalizarHex } from '../engine/colorUtil';
import { fuentePorNombre } from '../data';
import type { Ajustes, Tema } from './store';

export const APP_ID = 'brujula-de-marca';

export interface ArchivoProyecto extends ProyectoGuardado { app: typeof APP_ID; exportado: string }

export type ResultadoImportacion =
  | { ok: true; proyecto: ProyectoGuardado }
  | { ok: false; error: 'noJson' | 'noProyecto' | 'versionNueva'; version?: number };

const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const uno = <T extends string>(v: unknown, permitidos: readonly T[], porDefecto: T): T => (permitidos.includes(v as T) ? (v as T) : porDefecto);

export function serializarProyecto(p: ProyectoGuardado, ahora = new Date()): string {
  const archivo: ArchivoProyecto = { app: APP_ID, exportado: ahora.toISOString(), ...p, versionEsquema: VERSION_ESQUEMA };
  return JSON.stringify(archivo, null, 2);
}

/** Valida un archivo importado. Acepta proyectos de esta versión del esquema o anteriores. */
export function leerProyecto(texto: string, ahora = new Date()): ResultadoImportacion {
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { return { ok: false, error: 'noJson' }; }
  return validarProyecto(datos, ahora);
}

/** Valida un proyecto ya leído como JSON (suelto o dentro de un respaldo). */
export function validarProyecto(datos: unknown, ahora = new Date()): ResultadoImportacion {
  if (!esObjeto(datos) || typeof datos.id !== 'string' || !esObjeto(datos.respuestas) || typeof datos.versionEsquema !== 'number') {
    return { ok: false, error: 'noProyecto' };
  }
  if (datos.versionEsquema > VERSION_ESQUEMA) return { ok: false, error: 'versionNueva', version: datos.versionEsquema };

  const respuestas: Record<string, Respuesta> = {};
  for (const [id, r] of Object.entries(datos.respuestas)) {
    if (!esObjeto(r)) continue;
    respuestas[id] = {
      preguntaId: id, valor: r.valor,
      ...(r.noSeAun === true ? { noSeAun: true } : {}),
      actualizada: typeof r.actualizada === 'string' ? r.actualizada : ahora.toISOString(),
    };
  }
  const iso = ahora.toISOString();
  const proyecto: ProyectoGuardado = {
    id: datos.id,
    versionEsquema: VERSION_ESQUEMA,
    nombre: typeof datos.nombre === 'string' ? datos.nombre : '',
    nicho: typeof datos.nicho === 'string' ? datos.nicho : '',
    modo: uno<Modo>(datos.modo, ['guiado', 'estudio'], 'guiado'),
    duracion: uno<Duracion>(datos.duracion, ['expres', 'completo'], 'expres'),
    tratoInterfaz: uno(datos.tratoInterfaz, ['tu', 'usted'] as const, 'tu'),
    respuestas,
    propuestas: Array.isArray(datos.propuestas) ? (datos.propuestas as ProyectoGuardado['propuestas']) : [],
    contradiccionesMantenidas: Array.isArray(datos.contradiccionesMantenidas) ? datos.contradiccionesMantenidas.filter((x): x is string => typeof x === 'string') : [],
    ...(leerPunto(datos.objetivoManual) ? { objetivoManual: leerPunto(datos.objetivoManual) } : {}),
    ...(leerEdiciones(datos.edicionesColor) ? { edicionesColor: leerEdiciones(datos.edicionesColor) } : {}),
    ...(ESTRATEGIAS.includes(datos.propuestaElegidaId as Estrategia) ? { propuestaElegidaId: datos.propuestaElegidaId as Estrategia } : {}),
    ...(leerTipografia(datos.tipografiaElegida) ? { tipografiaElegida: leerTipografia(datos.tipografiaElegida) } : {}),
    ...(leerTextos(datos.textosEditados) ? { textosEditados: leerTextos(datos.textosEditados) } : {}),
    ...(numero(datos.esloganElegido, 0, 4) !== null ? { esloganElegido: Math.floor(numero(datos.esloganElegido, 0, 4)!) } : {}),
    ...(limpiarEtiqueta(datos.etiqueta) ? { etiqueta: limpiarEtiqueta(datos.etiqueta) } : {}),
    ...(datos.archivado === true ? { archivado: true as const } : {}),
    ...(Array.isArray(datos.deCliente) ? { deCliente: datos.deCliente.filter((x): x is string => typeof x === 'string' && x in respuestas) } : {}),
    ...(typeof datos.clienteRecibido === 'string' && !Number.isNaN(Date.parse(datos.clienteRecibido)) ? { clienteRecibido: datos.clienteRecibido } : {}),
    creado: typeof datos.creado === 'string' ? datos.creado : iso,
    actualizado: typeof datos.actualizado === 'string' ? datos.actualizado : iso,
  };
  return { ok: true, proyecto };
}

const ESTRATEGIAS: Estrategia[] = ['sector', 'diferencia', 'equilibrio', 'atrevida'];
const ROLES: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];
const numero = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null);

function leerPunto(v: unknown): PuntoMapa | undefined {
  if (!esObjeto(v)) return undefined;
  const x = numero(v.x, -1, 1), y = numero(v.y, -1, 1), croma = numero(v.croma, 0, 1);
  return x === null || y === null || croma === null ? undefined : { x, y, croma };
}

function leerEdiciones(v: unknown): Partial<Record<Estrategia, EdicionPropuesta>> | undefined {
  if (!esObjeto(v)) return undefined;
  const res: Partial<Record<Estrategia, EdicionPropuesta>> = {};
  for (const e of ESTRATEGIAS) {
    const ed = v[e];
    if (!esObjeto(ed)) continue;
    const bloqueados: Partial<Record<Rol, string>> = {};
    if (esObjeto(ed.bloqueados)) for (const r of ROLES) { const h = typeof ed.bloqueados[r] === 'string' ? normalizarHex(ed.bloqueados[r] as string) : null; if (h) bloqueados[r] = h; }
    res[e] = { bloqueados, variante: Math.floor(numero(ed.variante, 0, 1000) ?? 0) };
  }
  return Object.keys(res).length ? res : undefined;
}

function leerTipografia(v: unknown): { titulos: string; texto: string } | undefined {
  if (!esObjeto(v) || typeof v.titulos !== 'string' || typeof v.texto !== 'string') return undefined;
  if (!fuentePorNombre.has(v.titulos) || !fuentePorNombre.has(v.texto)) return undefined;
  return { titulos: v.titulos, texto: v.texto };
}

const CLAVES_TEXTO: ClaveTexto[] = [
  'proposito', 'mision', 'promesa', 'posicionamiento', 'unicidad', 'pitch', 'eslogan0', 'eslogan1', 'eslogan2', 'eslogan3', 'eslogan4',
  'bio', 'whatsapp', 'queja', 'lanzamiento', 'firma',
  ...(['ideogram', 'recraft', 'midjourney'] as const).flatMap((h) => (['es', 'en'] as const).map((i) => `prompt_${h}_${i}` as const)),
];

function leerTextos(v: unknown): Partial<Record<ClaveTexto, string>> | undefined {
  if (!esObjeto(v)) return undefined;
  const res: Partial<Record<ClaveTexto, string>> = {};
  for (const c of CLAVES_TEXTO) if (typeof v[c] === 'string') res[c] = (v[c] as string).slice(0, 5000);
  return Object.keys(res).length ? res : undefined;
}

/** Nombre de archivo para descargar: brujula-<marca>-<fecha>.json */
export function nombreArchivo(p: Pick<ProyectoGuardado, 'nombre'>, ahora = new Date()): string {
  const base = (p.nombre || 'marca').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'marca';
  return `brujula-${base}-${ahora.toISOString().slice(0, 10)}.json`;
}

// ───────── Fase 3: etiqueta y respaldo completo ─────────

export const MAX_ETIQUETA = 60;

/** Etiqueta de la biblioteca: recortada y con un máximo; vacía no cuenta. */
export function limpiarEtiqueta(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const e = v.trim().slice(0, MAX_ETIQUETA).trim();
  return e || undefined;
}

export interface ArchivoRespaldo {
  app: typeof APP_ID;
  tipo: 'respaldo';
  exportado: string;
  versionEsquema: number;
  proyectos: ProyectoGuardado[];
  ajustes: Ajustes;
  /** Solo si hay valores calibrados. */
  calibracion?: Calibracion;
}

export function serializarRespaldo(proyectos: ProyectoGuardado[], ajustes: Ajustes, ahora = new Date(), calibracion?: Calibracion): string {
  const archivo: ArchivoRespaldo = { app: APP_ID, tipo: 'respaldo', exportado: ahora.toISOString(), versionEsquema: VERSION_ESQUEMA, proyectos, ajustes };
  if (calibracion && Object.keys(calibracion.valores).length) archivo.calibracion = calibracion;
  return JSON.stringify(archivo);
}

// ───────── Fase 3: calibración ─────────

export const VERSION_CALIBRACION = 1;

/** Archivo de calibración: los valores que difieren del inicial, con su clave (ver src/data/calibracion.json). */
export function serializarCalibracion(c: Calibracion, ahora = new Date()): string {
  return JSON.stringify({ app: APP_ID, tipo: 'calibracion', version: VERSION_CALIBRACION, exportado: ahora.toISOString(), valores: c.valores }, null, 1);
}

export type ResultadoArchivo =
  | { ok: true; tipo: 'proyecto'; proyecto: ProyectoGuardado }
  | { ok: true; tipo: 'respaldo'; proyectos: ProyectoGuardado[]; descartados: number; ajustes?: Partial<Ajustes>; calibracion?: Calibracion }
  | { ok: true; tipo: 'respuestasCliente'; datos: string }
  | { ok: true; tipo: 'calibracion'; calibracion: Calibracion; descartados: number }
  | { ok: false; error: 'noJson' | 'noProyecto' | 'versionNueva'; version?: number };

/** Lee lo que se suba en «Importar»: un proyecto suelto o un respaldo de toda la biblioteca. */
export function leerArchivo(texto: string, ahora = new Date()): ResultadoArchivo {
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { return { ok: false, error: 'noJson' }; }
  if (!esObjeto(datos)) return { ok: false, error: 'noProyecto' };
  // Respuestas del cliente que no cupieron en un enlace: se abren igual que el enlace (ver features/cliente).
  if (datos.tipo === 'respuestasCliente') {
    return datos.app === APP_ID && typeof datos.datos === 'string' && /^[zj][A-Za-z0-9_-]+$/.test(datos.datos)
      ? { ok: true, tipo: 'respuestasCliente', datos: datos.datos }
      : { ok: false, error: 'noProyecto' };
  }
  if (datos.tipo === 'calibracion') {
    if (datos.app !== APP_ID || typeof datos.version !== 'number') return { ok: false, error: 'noProyecto' };
    if (datos.version > VERSION_CALIBRACION) return { ok: false, error: 'versionNueva', version: datos.version };
    return { ok: true, tipo: 'calibracion', ...limpiarCalibracion(datos) };
  }
  if (datos.tipo !== 'respaldo') {
    const r = validarProyecto(datos, ahora);
    return r.ok ? { ok: true, tipo: 'proyecto', proyecto: r.proyecto } : r;
  }
  if (datos.app !== APP_ID || !Array.isArray(datos.proyectos) || typeof datos.versionEsquema !== 'number') return { ok: false, error: 'noProyecto' };
  if (datos.versionEsquema > VERSION_ESQUEMA) return { ok: false, error: 'versionNueva', version: datos.versionEsquema };
  const proyectos: ProyectoGuardado[] = [];
  let descartados = 0;
  for (const p of datos.proyectos) {
    const r = validarProyecto(p, ahora);
    if (r.ok) proyectos.push(r.proyecto); else descartados += 1;
  }
  const ajustes = leerAjustes(datos.ajustes);
  const { calibracion } = limpiarCalibracion(datos.calibracion);
  return {
    ok: true, tipo: 'respaldo', proyectos, descartados, ...(ajustes ? { ajustes } : {}),
    ...(Object.keys(calibracion.valores).length ? { calibracion } : {}),
  };
}

const TEMAS: Tema[] = ['sistema', 'claro', 'oscuro'];
/** Un logo de consultor válido: PNG en data URL (así lo guarda Ajustes), de tamaño razonable. */
const LOGO = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

function leerAjustes(v: unknown): Partial<Ajustes> | undefined {
  if (!esObjeto(v)) return undefined;
  const a: Partial<Ajustes> = {};
  if (v.tratoPorDefecto === 'tu' || v.tratoPorDefecto === 'usted') a.tratoPorDefecto = v.tratoPorDefecto;
  if (TEMAS.includes(v.tema as Tema)) a.tema = v.tema as Tema;
  if (typeof v.mostrarPasion === 'boolean') a.mostrarPasion = v.mostrarPasion;
  if (typeof v.consultor === 'string') a.consultor = v.consultor.slice(0, 120);
  if (typeof v.logoConsultor === 'string' && v.logoConsultor.length < 600_000 && LOGO.test(v.logoConsultor)) a.logoConsultor = v.logoConsultor;
  if (esObjeto(v.ia)) {
    const ia = v.ia;
    a.ia = {
      activa: ia.activa === true,
      modo: ia.modo === 'copiar' ? 'copiar' : 'clave',
      modelo: ia.modelo === 'haiku' ? 'haiku' : 'opus',
      ...(typeof ia.avisoAceptado === 'string' && !Number.isNaN(Date.parse(ia.avisoAceptado)) ? { avisoAceptado: ia.avisoAceptado } : {}),
    };
  }
  return Object.keys(a).length ? a : undefined;
}
