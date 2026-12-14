// "Ver de dónde sale" y "Ajustar": cada resultado enlaza a las preguntas que lo originan.
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { preguntaPorId } from '../../data';
import { BotonLink } from '../../ui/componentes';

export const rutaAjuste = (idProyecto: string, pregunta: string, volver = 'diagnostico') => `/p/${idProyecto}/preguntas/${pregunta}?volver=${volver}`;

export function Origen({ preguntas, supuestas = [], volver = 'diagnostico' }: { preguntas: string[]; supuestas?: string[]; volver?: string }) {
  const t = useT();
  const { proyecto } = useProyecto();
  if (preguntas.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-start gap-x-4 gap-y-1">
      <details className="min-w-0">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-acento underline underline-offset-2">{t('diagnostico.verOrigen')}</summary>
        <p className="mt-1">{t('diagnostico.origen')}</p>
        <ul className="mt-1 list-disc pl-5">
          {preguntas.map((id) => (
            <li key={id}>
              <Link to={rutaAjuste(proyecto.id, id, volver)} className="inline-block py-2">{id} · {preguntaPorId.get(id)?.titulo}</Link>
              {supuestas.includes(id) && <span className="text-texto-suave"> ({t('diagnostico.supuesto')})</span>}
            </li>
          ))}
        </ul>
      </details>
      <BotonLink to={rutaAjuste(proyecto.id, preguntas[0], volver)} variante="fantasma" className="-ml-2" aria-label={t('diagnostico.ajustarPregunta', { pregunta: `${preguntas[0]} · ${preguntaPorId.get(preguntas[0])?.titulo ?? ''}` })}>
        {t('diagnostico.ajustar')}
      </BotonLink>
    </div>
  );
}
