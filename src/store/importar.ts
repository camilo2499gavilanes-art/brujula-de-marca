// Exportar e importar proyectos en JSON. Lógica pura: la usa el store y la prueban los tests.
import { VERSION_ESQUEMA, type Duracion, type Modo, type ProyectoGuardado, type Respuesta } from '../types';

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
    creado: typeof datos.creado === 'string' ? datos.creado : iso,
    actualizado: typeof datos.actualizado === 'string' ? datos.actualizado : iso,
  };
  return { ok: true, proyecto };
}

/** Nombre de archivo para descargar: brujula-<marca>-<fecha>.json */
export function nombreArchivo(p: Pick<ProyectoGuardado, 'nombre'>, ahora = new Date()): string {
  const base = (p.nombre || 'marca').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'marca';
  return `brujula-${base}-${ahora.toISOString().slice(0, 10)}.json`;
}
