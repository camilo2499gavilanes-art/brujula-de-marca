// Prisma de identidad de Kapferer armado con las respuestas. Una cara vacía aparece como tarea pendiente.
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { emocionPorId, paletaPorId, preguntaPorId } from '../../data';
import { tieneValor } from '../../engine/recorrido';
import { lista } from '../../i18n';
import { Muestra } from '../../ui/componentes';
import { resumenDeslizador, resumenRespuesta } from '../questionnaire/resumen';
import { rutaAjuste } from './Origen';
import type { ValorColoresMarca, ValorDeslizadores, ValorSiNo } from '../../types';

type Faceta = 'fisico' | 'personalidad' | 'relacion' | 'cultura' | 'reflejo' | 'autoimagen';
const FUENTES: Record<Faceta, string[]> = {
  fisico: ['F1', 'F4', 'A5'],
  personalidad: ['E3', 'E2', 'E1'],
  relacion: ['G1', 'B4', 'C7'],
  cultura: ['B1', 'B5', 'F5'],
  reflejo: ['C1'],
  autoimagen: ['C3', 'C2'],
};
// Columnas: exteriorización (izquierda) e interiorización (derecha); filas: emisor arriba, receptor abajo.
const ORDEN: Faceta[] = ['fisico', 'personalidad', 'relacion', 'cultura', 'reflejo', 'autoimagen'];

export function Prisma() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const ef = analisis.efectivas;
  const valor = (id: string) => { const r = ef[id]; return r && !r.noSeAun && tieneValor(preguntaPorId.get(id)!, r.valor) ? r.valor : undefined; };

  // Cada línea lleva la pregunta de origen, para marcar los supuestos del modo Exprés.
  function contenido(f: Faceta): [string, React.ReactNode][] {
    const out: [string, React.ReactNode][] = [];
    const texto = (id: string) => { const v = valor(id); if (v !== undefined) out.push([id, resumenRespuesta(preguntaPorId.get(id)!, v)]); };
    if (f === 'fisico') {
      const f1 = valor('F1') as string[] | undefined;
      if (f1?.length) out.push(['F1', f1.map((e) => emocionPorId.get(e)?.etiqueta).join(', ')]);
      const f4 = valor('F4') as ValorColoresMarca | undefined;
      for (const c of [f4?.obligatorio, ...(f4?.encanta ?? [])].filter((x): x is string => !!x)) out.push(['F4', <Muestra key={c} hex={c} tamano="sm" />]);
      texto('A5');
    }
    if (f === 'personalidad') {
      const e3 = valor('E3') as ValorSiNo | undefined;
      if (e3?.si.length) out.push(['E3', resumenRespuesta(preguntaPorId.get('E3')!, { si: e3.si, no: [] })]);
      const e2 = valor('E2') as ValorDeslizadores | undefined;
      if (e2) {
        const p = preguntaPorId.get('E2')!;
        const fuertes = Object.entries(e2).filter(([, v]) => Math.abs(v - 4) >= 2).sort((a, b) => Math.abs(b[1] - 4) - Math.abs(a[1] - 4)).slice(0, 3);
        if (fuertes.length) out.push(['E2', fuertes.map(([id]) => resumenDeslizador(p, e2, id)).join(', ')]);
      }
      texto('E1');
    }
    if (f === 'relacion') {
      const g1 = valor('G1') as string | undefined;
      if (g1) out.push(['G1', t('diagnostico.tratoDe', { trato: resumenRespuesta(preguntaPorId.get('G1')!, g1) })]);
      texto('B4'); texto('C7');
    }
    if (f === 'cultura') { texto('B1'); texto('B5'); texto('F5'); }
    if (f === 'reflejo') texto('C1');
    if (f === 'autoimagen') { texto('C3'); texto('C2'); }
    return out;
  }

  const [antes, despues] = t('diagnostico.pendiente', { preguntas: '\u0000' }).split('\u0000');
  return (
    <div>
      <div className="mb-2 hidden grid-cols-2 gap-4 font-semibold text-texto-suave md:grid">
        <p>{t('diagnostico.haciaAfuera')}</p><p>{t('diagnostico.haciaAdentro')}</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {ORDEN.map((f, i) => {
          const [nombre, desc] = lista(`diagnostico.faceta.${f}`);
          const items = contenido(f);
          const faltan = FUENTES[f].filter((id) => valor(id) === undefined);
          return (
            <li key={f} className="rounded-xl border border-borde-suave bg-superficie p-4">
              {i % 2 === 0 && i < 2 && <p className="mb-1 text-texto-suave">{t('diagnostico.emisor')}</p>}
              {i % 2 === 0 && i >= 4 && <p className="mb-1 text-texto-suave">{t('diagnostico.receptor')}</p>}
              <h3 className="text-lg font-semibold">{nombre}</h3>
              <p className="text-texto-suave">{desc}</p>
              {items.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {items.map(([id, x], k) => (
                    <li key={k}>{x}{ef[id]?.supuesto && <span className="text-texto-suave"> ({t('diagnostico.supuesto')})</span>}</li>
                  ))}
                </ul>
              )}
              {items.length === 0 && faltan.length > 0 && (
                <p className="mt-2 font-medium">
                  {antes}
                  {faltan.map((id, k) => <span key={id}>{k > 0 && ', '}<Link to={rutaAjuste(proyecto.id, id)}>{id} · {preguntaPorId.get(id)?.titulo}</Link></span>)}
                  {despues}
                </p>
              )}
              {f === 'fisico' && (
                <p className="mt-2 text-texto-suave">
                  {t('diagnostico.fisicoKit', { familia: paletaPorId.get(analisis.color.activa.familiaId)?.nombre ?? '', titulos: analisis.tipografia.activo.titulos, texto: analisis.tipografia.activo.texto })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
