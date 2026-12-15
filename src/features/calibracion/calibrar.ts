// Lógica pura de la pantalla de calibración: leer números escritos a mano, mostrarlos, contar cambios por grupo
// y comparar un proyecto con los valores iniciales y con la calibración (vista previa antes/después).
import { ROLES } from '../../engine/contrast';
import { DIMENSIONES } from '../../engine/personality';
import { BRIEF, GRUPOS, PARAMETROS, parametroPorClave, type Calibracion, type Calibrado, type GrupoParametro } from '../../engine/calibracion';
import { analizar } from '../../store/useAnalisis';
import type { Arquetipo, Dimension, ProyectoGuardado, PuntoMapa, Propuesta, Rol } from '../../types';

/** Lee un número escrito por la persona: coma o punto decimal, y el signo menos tipográfico. Si no es un número, null. */
export function leerNumero(texto: string): number | null {
  const limpio = texto.trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
  if (!/^[-+]?(\d+(\.\d*)?|\.\d+)$/.test(limpio)) return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

const decimales = (n: number) => {
  const s = (Math.round(Math.abs(n) * 1e4) / 1e4).toFixed(4).replace(/0+$/, '');
  return s.length - s.indexOf('.') - 1;
};

/** Un valor como se escribe en Colombia (coma decimal), con los decimales del paso o del propio valor (máximo 4). */
export function formatoValor(v: number, paso = 0.01): string {
  const d = Math.min(4, Math.max(decimales(paso), decimales(v)));
  // Signo menos tipográfico (−), como en el resto de la app; leerNumero lo acepta de vuelta.
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: d, useGrouping: false }).format(v).replace('-', '−');
}

/** Cuántos valores calibrados hay en cada grupo. */
export function cambiosPorGrupo(c: Calibracion): Record<GrupoParametro, number> {
  const cuenta = Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<GrupoParametro, number>;
  for (const clave of Object.keys(c.valores)) {
    const p = parametroPorClave.get(clave);
    if (p) cuenta[p.grupo]++;
  }
  return cuenta;
}

/** Los valores de un grupo que no son coordenadas ni efectos (los 41 del catálogo). */
export const parametrosDeGrupo = (g: GrupoParametro) => PARAMETROS.filter((p) => p.grupo === g && p.destino.tipo === 'valor');

// ───────── Vista previa ─────────

export interface ResumenProyecto {
  arquetipos: { principal: Arquetipo | null; secundario: Arquetipo | null };
  dimensiones: Record<Dimension, number>;
  /** Punto objetivo en el mapa, redondeado a dos decimales. */
  punto: PuntoMapa;
  /** El punto lo movió la persona a mano: la calibración no lo cambia. */
  manual: boolean;
  recomendada: Propuesta['estrategia'];
  colores: Record<Rol, string>;
  tensiones: string[];
}

export type Aspecto = 'arquetipos' | 'dimensiones' | 'punto' | 'recomendada' | 'colores' | 'tensiones';
export const ASPECTOS: Aspecto[] = ['arquetipos', 'dimensiones', 'punto', 'recomendada', 'colores', 'tensiones'];

const dos = (n: number) => Math.round(n * 100) / 100 + 0;

/** Lo que se compara de un proyecto: sale del mismo análisis que alimenta el kit. */
export function resumir(p: ProyectoGuardado, cal: Calibrado = BRIEF): ResumenProyecto {
  const a = analizar(p, cal);
  const { punto } = a.color.objetivo;
  return {
    arquetipos: { principal: a.personalidad.principal, secundario: a.personalidad.secundario },
    dimensiones: Object.fromEntries(DIMENSIONES.map((d) => [d, Math.round(a.personalidad.dimensiones[d])])) as Record<Dimension, number>,
    punto: { x: dos(punto.x), y: dos(punto.y), croma: dos(punto.croma) },
    manual: a.color.objetivo.manual,
    recomendada: (a.color.propuestas.find((x) => x.recomendada) ?? a.color.propuestas[0]).estrategia,
    colores: Object.fromEntries(ROLES.map((r) => [r, a.color.activa.colores[r]])) as Record<Rol, string>,
    tensiones: a.contradicciones.map((c) => c.id),
  };
}

export interface Comparacion {
  antes: ResumenProyecto;
  despues: ResumenProyecto;
  cambios: Record<Aspecto, boolean>;
  /** Cuántos aspectos cambiaron. */
  total: number;
}

/** El proyecto con los valores iniciales y con la calibración, aspecto por aspecto. */
export function compararConInicial(p: ProyectoGuardado, cal: Calibrado): Comparacion {
  const antes = resumir(p, BRIEF);
  const despues = cal === BRIEF ? antes : resumir(p, cal);
  const cambios = Object.fromEntries(ASPECTOS.map((k) => [k, JSON.stringify(antes[k]) !== JSON.stringify(despues[k])])) as Record<Aspecto, boolean>;
  return { antes, despues, cambios, total: ASPECTOS.filter((k) => cambios[k]).length };
}
