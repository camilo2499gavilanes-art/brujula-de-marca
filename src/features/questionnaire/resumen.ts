// Resumen corto y legible de una respuesta, para el diagnóstico, la vista previa y el panel de Estudio.
import { emocionPorId, nichoPorId } from '../../data';
import type {
  PreguntaApp, ValorActivos, ValorArquetipo, ValorCliente, ValorColoresMarca, ValorCompetidores, ValorDeslizadores,
  ValorNicho, ValorNombre, ValorPares, ValorRaices, ValorSector, ValorSiNo, ValorUnicidad, ValorValores,
} from '../../types';
import { listaHumana } from '../../engine/explain';

const corto = (s: string, max = 90) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const etiqueta = (p: PreguntaApp, id: string) => p.opciones?.find((o) => o.id === id)?.etiqueta ?? id;

/** "Exclusiva (6 de 7)" para un deslizador concreto, o vacío si está en el centro o sin mover. */
export function resumenDeslizador(p: PreguntaApp, valor: ValorDeslizadores | undefined, id: string): string {
  const d = p.deslizadores?.find((x) => x.id === id);
  const v = valor?.[id];
  if (!d || v === undefined) return '';
  if (v === 4) return `${d.izquierda.etiqueta} ↔ ${d.derecha.etiqueta} (4 de 7)`;
  return `${v > 4 ? d.derecha.etiqueta : d.izquierda.etiqueta} (${v} de 7)`;
}

export function resumenRespuesta(p: PreguntaApp, valor: unknown): string {
  if (valor === undefined || valor === null) return '';
  const o = valor as Record<string, unknown>;
  switch (p.variante) {
    case 'nombre': { const v = valor as ValorNombre; return v.sinNombre ? '—' : v.texto; }
    case 'nicho': { const v = valor as ValorNicho; return [nichoPorId.get(v.nicho)?.nombreCorto, v.frase].filter(Boolean).join(': '); }
    case 'activos': { const v = valor as ValorActivos; return [...(v.conservar ?? []).map((c) => p.casillas?.find((x) => x.id === c)?.etiqueta ?? c), ...(v.colores ?? [])].join(', '); }
    case 'valores': return Object.keys(valor as ValorValores).map((id) => etiqueta(p, id)).join(', ');
    case 'cliente': { const v = valor as ValorCliente; return corto([v.rangos?.map((r) => etiqueta(p, r)).join(', '), v.texto].filter(Boolean).join(' · ')); }
    case 'competidores': return (valor as ValorCompetidores).competidores.map((c) => c.nombre).filter(Boolean).join(', ');
    case 'sector': return ((valor as ValorSector).colores ?? []).join(', ');
    case 'unicidad': { const v = valor as ValorUnicidad; return corto(`Somos la única marca de ${v.categoria || '___'} que ${v.diferencia || '___'}`, 140); }
    case 'lista': return corto((valor as string[]).join(' · '));
    case 'siNo': { const v = valor as ValorSiNo; return [v.si.length ? `Sí: ${v.si.map((x) => etiqueta(p, x)).join(', ')}` : '', v.no.length ? `Nunca: ${v.no.map((x) => etiqueta(p, x)).join(', ')}` : ''].filter(Boolean).join(' · '); }
    case 'vocabulario': { const v = valor as ValorSiNo; return [v.si.join(', '), v.no.length ? `No: ${v.no.join(', ')}` : ''].filter(Boolean).join(' · '); }
    case 'arquetipo': { const v = valor as ValorArquetipo; return [v.principal, v.secundario].filter(Boolean).map((id) => `«${etiqueta(p, id as string)}»`).join(' y '); }
    case 'emociones': return listaHumana((valor as string[]).map((id) => emocionPorId.get(id)?.etiqueta ?? id));
    case 'marca': { const v = valor as ValorColoresMarca; return [v.obligatorio ? `Obligatorio ${v.obligatorio}` : '', v.encanta.length ? `Le encanta ${v.encanta.join(', ')}` : '', v.vetados.length ? `Vetados ${v.vetados.join(', ')}` : ''].filter(Boolean).join(' · '); }
    case 'raices': { const v = valor as ValorRaices; return corto([v.chips.map((c) => etiqueta(p, c)).join(', '), v.texto].filter(Boolean).join(' · ')); }
    default: break;
  }
  switch (p.tipo) {
    case 'texto': case 'textoLargo': return corto(String(valor));
    case 'unica': return etiqueta(p, String(valor));
    case 'multiple': case 'ranking': return (valor as string[]).length ? (valor as string[]).map((id) => etiqueta(p, id)).join(p.tipo === 'ranking' ? ' › ' : ', ') : 'Ninguna';
    case 'deslizador': return (p.deslizadores ?? []).map((d) => resumenDeslizador(p, o as ValorDeslizadores, d.id)).filter((s) => s && !s.includes('↔')).join(', ') || 'En el centro';
    case 'pares': return (p.deslizadores ?? []).map((d) => { const lado = (valor as ValorPares)[d.id]; return lado ? d[lado].etiqueta : ''; }).filter(Boolean).join(', ');
    default: return '';
  }
}
