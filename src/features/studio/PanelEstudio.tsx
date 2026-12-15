// Modo Estudio: puntajes en vivo mientras el cliente responde, con lo que movió la pregunta actual.
import { useProyecto, useT } from '../../app/contexto';
import { arquetipoPorId, DIMENSIONES_DEF } from '../../data';
import { ARQUETIPOS, DIMENSIONES } from '../../engine/personality';
import { useApp } from '../../store/store';
import { Barra, BotonLink, Tarjeta } from '../../ui/componentes';

const signo = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n * 100) / 100)}`;

export function PanelEstudio({ preguntaId }: { preguntaId?: string }) {
  const t = useT();
  const { analisis } = useProyecto();
  const mostrarPasion = useApp((s) => s.ajustes.mostrarPasion);
  const calibrados = useApp((s) => Object.keys(s.calibracion.valores).length);
  const { personalidad, contradicciones } = analisis;
  const dims = DIMENSIONES.filter((d) => d !== 'pasion' || mostrarPasion);
  const top = [...ARQUETIPOS].sort((a, b) => personalidad.detalle.combinado[b] - personalidad.detalle.combinado[a]).slice(0, 3).filter((a) => personalidad.arquetipos[a] > 0);
  const movidas = preguntaId
    ? DIMENSIONES.flatMap((d) => personalidad.aportesDimension[d].filter((a) => a.preguntaId === preguntaId).map((a) => ({ ...a, d })))
    : [];
  return (
    <Tarjeta as="section" className="space-y-5">
      <h2 className="text-lg font-semibold">{t('estudio.titulo')}</h2>
      <div>
        <h3 className="mb-2 font-semibold text-texto-suave">{t('estudio.dimensiones')}</h3>
        <div className="space-y-2">
          {dims.map((d) => <Barra key={d} etiqueta={DIMENSIONES_DEF.find((x) => x.id === d)?.nombre ?? d} valor={personalidad.dimensiones[d]} />)}
        </div>
      </div>
      <div>
        <h3 className="mb-2 font-semibold text-texto-suave">{t('estudio.arquetipos')}</h3>
        {top.length === 0 ? <p className="text-texto-suave">—</p> : (
          <ol className="space-y-1">{top.map((a) => <li key={a} className="flex justify-between"><span>{arquetipoPorId.get(a)?.nombre}</span><span className="font-semibold tabular-nums">{Math.round(personalidad.arquetipos[a])}</span></li>)}</ol>
        )}
      </div>
      {preguntaId && (
        <div>
          <h3 className="mb-2 font-semibold text-texto-suave">{t('estudio.estaPregunta')}</h3>
          {movidas.length === 0 ? <p className="text-texto-suave">{t('estudio.nada')}</p> : (
            <ul className="space-y-1">
              {movidas.map((m, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span>{m.etiqueta} → {DIMENSIONES_DEF.find((x) => x.id === m.d)?.nombre}</span>
                  <span className="font-semibold tabular-nums">{signo(m.valor)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <p className={contradicciones.length ? 'font-semibold text-aviso' : 'text-texto-suave'}>
        {contradicciones.length ? t('estudio.tensiones', { n: contradicciones.length }) : t('estudio.sinTensiones')}
      </p>
      <div className="border-t border-borde-suave pt-4">
        {calibrados > 0 && <p className="text-texto-suave">{t('estudio.calibrados', { n: calibrados })}</p>}
        <BotonLink to="/calibracion" variante="fantasma" className="-ml-4">{t('estudio.calibrar')}</BotonLink>
      </div>
    </Tarjeta>
  );
}
