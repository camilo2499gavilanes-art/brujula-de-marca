// Contenido del prisma de identidad de Kapferer, sin React: lo usan el diagnóstico y el manual en PDF.
import { emocionPorId, preguntaPorId } from '../../data';
import { tieneValor } from '../../engine/recorrido';
import { resumenDeslizador, resumenRespuesta } from '../questionnaire/resumen';
import type { Respuesta, ValorColoresMarca, ValorDeslizadores, ValorSiNo } from '../../types';

export type Faceta = 'fisico' | 'personalidad' | 'relacion' | 'cultura' | 'reflejo' | 'autoimagen';

/** Preguntas de las que sale cada cara del prisma. */
export const FUENTES_PRISMA: Record<Faceta, string[]> = {
  fisico: ['F1', 'F4', 'A5'],
  personalidad: ['E3', 'E2', 'E1'],
  relacion: ['G1', 'B4', 'C7'],
  cultura: ['B1', 'B5', 'F5'],
  reflejo: ['C1'],
  autoimagen: ['C3', 'C2'],
};
// Columnas: exteriorización (izquierda) e interiorización (derecha); filas: emisor arriba, receptor abajo.
export const ORDEN_PRISMA: Faceta[] = ['fisico', 'personalidad', 'relacion', 'cultura', 'reflejo', 'autoimagen'];

/** Una línea de una cara: un texto o un color, con la pregunta de la que sale (para marcar los supuestos). */
export interface ItemPrisma { pregunta: string; texto?: string; hex?: string; supuesto: boolean }
export interface CaraPrisma { id: Faceta; items: ItemPrisma[]; faltan: string[] }

export function carasPrisma(ef: Record<string, Respuesta>, t: (k: string, v?: Record<string, string>) => string): CaraPrisma[] {
  const valor = (id: string) => { const r = ef[id]; return r && !r.noSeAun && tieneValor(preguntaPorId.get(id)!, r.valor) ? r.valor : undefined; };
  return ORDEN_PRISMA.map((f) => {
    const items: ItemPrisma[] = [];
    const agregar = (pregunta: string, x: { texto?: string; hex?: string }) => items.push({ pregunta, ...x, supuesto: !!ef[pregunta]?.supuesto });
    const texto = (id: string) => { const v = valor(id); if (v !== undefined) agregar(id, { texto: resumenRespuesta(preguntaPorId.get(id)!, v) }); };
    if (f === 'fisico') {
      const f1 = valor('F1') as string[] | undefined;
      if (f1?.length) agregar('F1', { texto: f1.map((e) => emocionPorId.get(e)?.etiqueta).join(', ') });
      const f4 = valor('F4') as ValorColoresMarca | undefined;
      for (const c of [f4?.obligatorio, ...(f4?.encanta ?? [])].filter((x): x is string => !!x)) agregar('F4', { hex: c });
      texto('A5');
    }
    if (f === 'personalidad') {
      const e3 = valor('E3') as ValorSiNo | undefined;
      if (e3?.si.length) agregar('E3', { texto: resumenRespuesta(preguntaPorId.get('E3')!, { si: e3.si, no: [] }) });
      const e2 = valor('E2') as ValorDeslizadores | undefined;
      if (e2) {
        const p = preguntaPorId.get('E2')!;
        const fuertes = Object.entries(e2).filter(([, v]) => Math.abs(v - 4) >= 2).sort((a, b) => Math.abs(b[1] - 4) - Math.abs(a[1] - 4)).slice(0, 3);
        if (fuertes.length) agregar('E2', { texto: fuertes.map(([id]) => resumenDeslizador(p, e2, id)).join(', ') });
      }
      texto('E1');
    }
    if (f === 'relacion') {
      const g1 = valor('G1') as string | undefined;
      if (g1) agregar('G1', { texto: t('diagnostico.tratoDe', { trato: resumenRespuesta(preguntaPorId.get('G1')!, g1) }) });
      texto('B4'); texto('C7');
    }
    if (f === 'cultura') { texto('B1'); texto('B5'); texto('F5'); }
    if (f === 'reflejo') texto('C1');
    if (f === 'autoimagen') { texto('C3'); texto('C2'); }
    return { id: f, items, faltan: FUENTES_PRISMA[f].filter((id) => valor(id) === undefined) };
  });
}
