// Próximos pasos (H3, nicho y producción) e indicadores para saber si la marca funciona (I1 y nicho).
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { preguntaPorId } from '../../data';
import { IconoCheck } from '../../ui/Iconos';
import { rutaAjuste } from '../diagnosis/Origen';

export function Pasos() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  return (
    <ol className="space-y-3">
      {analisis.kit.pasos.map((p) => (
        <li key={p.id} className="flex items-start gap-3 rounded-lg border border-borde-suave bg-superficie p-3">
          <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 ${p.hecho ? 'border-exito bg-exito text-superficie' : 'border-borde-fuerte'}`} aria-hidden="true">
            {p.hecho && <IconoCheck />}
          </span>
          <div className="min-w-0">
            <p><span className="sr-only">{t(p.hecho ? 'kit.pasos.hecho' : 'kit.pasos.porHacer')}: </span>{p.texto}</p>
            <p className="flex flex-wrap gap-x-4">
              {p.enlace && <a href={p.enlace.url} target="_blank" rel="noopener noreferrer" className="inline-block py-2">{p.enlace.texto}</a>}
              {p.ruta && <Link to={`/p/${proyecto.id}/${p.ruta}`} className="inline-block py-2">{t(`kit.solidez.ir.${p.ruta}`)}</Link>}
              {p.preguntas.filter((id) => id !== 'A2').map((id) => (
                <Link key={id} to={rutaAjuste(proyecto.id, id, 'kit')} className="inline-block py-2">{id} · {preguntaPorId.get(id)?.titulo}</Link>
              ))}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Indicadores() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const ind = analisis.kit.indicadores;
  return (
    <div className="space-y-3">
      <p>{t('kit.indicadores.intro')}</p>
      {ind.porSenal.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5">
          {ind.porSenal.map((x) => <li key={x.id}><strong>{x.senal}:</strong> {x.indicador}</li>)}
        </ul>
      ) : (
        <p>{t('kit.indicadores.sinSenales')} <Link to={rutaAjuste(proyecto.id, 'I1', 'kit')}>{t('diagnostico.ajustarPregunta', { pregunta: 'I1' })}</Link></p>
      )}
      {ind.supuesto && <p className="text-texto-suave">{t('kit.indicadores.supuesto')}</p>}
      {ind.delNicho && <p>{t('kit.indicadores.delNicho', { indicadores: ind.delNicho })}</p>}
    </div>
  );
}
