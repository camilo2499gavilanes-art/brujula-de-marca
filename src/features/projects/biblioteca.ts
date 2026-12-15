// Lógica pura de la biblioteca: buscar, filtrar y ordenar proyectos, su estado y tamaño,
// la alerta de paletas casi iguales en un mismo sector y los datos para comparar marcas lado a lado.
import { PREGUNTAS } from '../../data';
import { deltaEOK, nombreDeColor } from '../../engine/colorUtil';
import { UMBRAL_PARECIDO } from '../../engine/contradictions';
import { DIMENSIONES } from '../../engine/personality';
import { calcularAvance } from '../../engine/recorrido';
import { analizar } from '../../store/useAnalisis';
import { BRIEF, type Calibrado } from '../../engine/calibracion';
import type { Arquetipo, Dimension, ProyectoGuardado, Rol } from '../../types';

export type EstadoProyecto = 'en_curso' | 'completo';
export type OrdenBiblioteca = 'recientes' | 'creados' | 'nombre';

export interface FiltroBiblioteca {
  texto: string;
  /** Id del nicho, o '' para todos. */
  nicho: string;
  estado: '' | EstadoProyecto;
  /** true muestra solo los archivados; false, solo los activos. */
  archivados: boolean;
  orden: OrdenBiblioteca;
}

export const FILTRO_INICIAL: FiltroBiblioteca = { texto: '', nicho: '', estado: '', archivados: false, orden: 'recientes' };

/** Minúsculas, sin tildes ni diéresis (la ñ queda como n) y con los espacios recogidos. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
}

/** Completo cuando todas las preguntas del recorrido tienen respuesta o «Aún no lo sé», igual que el avance del cuestionario. */
export function estadoDe(p: ProyectoGuardado): EstadoProyecto {
  const { respondidas, total } = calcularAvance(p, PREGUNTAS);
  return respondidas >= total ? 'completo' : 'en_curso';
}

const COLACION = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

export function filtrarBiblioteca(lista: ProyectoGuardado[], f: FiltroBiblioteca, nombreNicho: (id: string) => string): ProyectoGuardado[] {
  const palabras = normalizar(f.texto).split(' ').filter(Boolean);
  const salen = lista.filter((p) => {
    if (p.invitacion) return false;
    if (Boolean(p.archivado) !== f.archivados) return false;
    if (f.nicho && p.nicho !== f.nicho) return false;
    if (f.estado && estadoDe(p) !== f.estado) return false;
    if (!palabras.length) return true;
    const donde = normalizar([p.nombre, p.etiqueta ?? '', nombreNicho(p.nicho)].join(' '));
    return palabras.every((w) => donde.includes(w));
  });
  const porFecha = (campo: 'creado' | 'actualizado') => (a: ProyectoGuardado, b: ProyectoGuardado) => b[campo].localeCompare(a[campo]);
  const orden = f.orden === 'nombre'
    ? (a: ProyectoGuardado, b: ProyectoGuardado) => COLACION.compare(a.nombre, b.nombre) || COLACION.compare(a.etiqueta ?? '', b.etiqueta ?? '')
    : porFecha(f.orden === 'creados' ? 'creado' : 'actualizado');
  return salen.sort(orden);
}

/** Tamaño legible en español: «820 B», «12,4 KB», «3,1 MB» (1 KB = 1024 B). */
export function formatoBytes(bytes: number): string {
  const n = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${n.format(bytes / 1024)} KB`;
  if (bytes < 1024 ** 3) return `${n.format(bytes / 1024 ** 2)} MB`;
  return `${n.format(bytes / 1024 ** 3)} GB`;
}

/** Etiqueta para una copia nueva: «Copia», y si ya hay copias de esa marca, «Copia 2», «Copia 3»… */
export function numeroDeCopia(lista: ProyectoGuardado[], nombre: string): number {
  const n = normalizar(nombre);
  return lista.filter((p) => normalizar(p.nombre) === n).length;
}

/** Bytes que ocupa el proyecto guardado (el mismo JSON que va al almacenamiento). */
export function tamanoProyecto(p: ProyectoGuardado): number {
  return new TextEncoder().encode(JSON.stringify(p)).length;
}

export interface Parecido { a: string; b: string; hexA: string; hexB: string; distancia: number }

/**
 * Parejas de marcas distintas del mismo sector cuyo color principal queda a ΔE OK < 0.10.
 * Las copias de una marca (mismo nombre) no se comparan entre sí y cuentan como una sola; los archivados no entran.
 */
export function paletasParecidas(lista: ProyectoGuardado[], principalDe: (p: ProyectoGuardado) => string | undefined, umbral = UMBRAL_PARECIDO): Parecido[] {
  const activos = lista.filter((p) => !p.archivado).sort((x, y) => x.creado.localeCompare(y.creado));
  const vistos = new Set<string>();
  const salida: Parecido[] = [];
  for (let i = 0; i < activos.length; i++) {
    for (let j = i + 1; j < activos.length; j++) {
      const a = activos[i], b = activos[j];
      if (a.nicho !== b.nicho) continue;
      const na = normalizar(a.nombre), nb = normalizar(b.nombre);
      if (na === nb) continue;
      const clave = [na, nb].sort().join('\u0000');
      if (vistos.has(clave)) continue;
      const hexA = principalDe(a), hexB = principalDe(b);
      if (!hexA || !hexB) continue;
      const distancia = deltaEOK(hexA, hexB);
      if (distancia >= umbral) continue;
      vistos.add(clave);
      salida.push({ a: a.id, b: b.id, hexA, hexB, distancia });
    }
  }
  return salida;
}

export const ROLES_COMPARACION: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];

export interface DatosComparacion {
  id: string;
  nombre: string;
  etiqueta?: string;
  nicho: string;
  dimensiones: { id: Dimension; valor: number }[];
  arquetipos: { principal: Arquetipo | null; secundario: Arquetipo | null };
  colores: { rol: Rol; hex: string; nombre: string }[];
  par: { titulos: string; texto: string };
  rasgos: string[];
  eslogan: string;
  solidez: { cumplidos: number; total: number };
  avance: { respondidas: number; total: number };
}

/** Lo que muestra la comparación, sacado del mismo análisis que alimenta el kit y los PDF. */
export function datosComparacion(p: ProyectoGuardado, cal: Calibrado = BRIEF): DatosComparacion {
  const a = analizar(p, cal);
  const colores = a.color.activa.colores;
  const eslogan = a.voz.esloganes[Math.min(p.esloganElegido ?? 0, a.voz.esloganes.length - 1)]?.texto ?? '';
  return {
    id: p.id,
    nombre: p.nombre,
    etiqueta: p.etiqueta,
    nicho: p.nicho,
    dimensiones: DIMENSIONES.map((d) => ({ id: d, valor: a.personalidad.dimensiones[d] })),
    arquetipos: { principal: a.personalidad.principal, secundario: a.personalidad.secundario },
    colores: ROLES_COMPARACION.map((rol) => ({ rol, hex: colores[rol], nombre: nombreDeColor(colores[rol]) })),
    par: { titulos: a.tipografia.activo.titulos, texto: a.tipografia.activo.texto },
    rasgos: a.voz.rasgos.map((r) => r.texto),
    eslogan,
    solidez: { cumplidos: a.kit.solidez.cumplidos, total: a.kit.solidez.total },
    avance: { respondidas: a.avance.respondidas, total: a.avance.total },
  };
}
