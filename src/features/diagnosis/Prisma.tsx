// Prisma de identidad de Kapferer armado con las respuestas. Una cara vacía aparece como tarea pendiente.
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { paletaPorId, preguntaPorId } from '../../data';
import { lista } from '../../i18n';
import { Muestra } from '../../ui/componentes';
import { rutaAjuste } from './Origen';
import { carasPrisma } from './prismaDatos';

export function Prisma() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const caras = carasPrisma(analisis.efectivas, t);

  const [antes, despues] = t('diagnostico.pendiente', { preguntas: '\u0000' }).split('\u0000');
  return (
    <div>
      <div className="mb-2 hidden grid-cols-2 gap-4 font-semibold text-texto-suave md:grid">
        <p>{t('diagnostico.haciaAfuera')}</p><p>{t('diagnostico.haciaAdentro')}</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {caras.map(({ id: f, items, faltan }, i) => {
          const [nombre, desc] = lista(`diagnostico.faceta.${f}`);
          return (
            <li key={f} className="rounded-xl border border-borde-suave bg-superficie p-4">
              {i % 2 === 0 && i < 2 && <p className="mb-1 text-texto-suave">{t('diagnostico.emisor')}</p>}
              {i % 2 === 0 && i >= 4 && <p className="mb-1 text-texto-suave">{t('diagnostico.receptor')}</p>}
              <h3 className="text-lg font-semibold">{nombre}</h3>
              <p className="text-texto-suave">{desc}</p>
              {items.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {items.map((x, k) => (
                    <li key={k}>{x.hex ? <Muestra hex={x.hex} tamano="sm" /> : x.texto}{x.supuesto && <span className="text-texto-suave"> ({t('diagnostico.supuesto')})</span>}</li>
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
