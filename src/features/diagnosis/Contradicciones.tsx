import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { arquetipoPorId, preguntaPorId } from '../../data';
import { valorDe } from '../../engine/recorrido';
import type { Contradiccion } from '../../engine/contradictions';
import { useApp } from '../../store/store';
import { Boton, BotonLink, Muestra } from '../../ui/componentes';
import { IconoAlerta, IconoCheck } from '../../ui/Iconos';
import { resumenDeslizador, resumenRespuesta } from '../questionnaire/resumen';
import { rutaAjuste } from './Origen';
import type { Arquetipo, ValorDeslizadores } from '../../types';

const nombreArq = (id: string | undefined) => (id ? arquetipoPorId.get(id as Arquetipo)?.nombre ?? id : '');

// Qué deslizador mostrar cuando la tensión viene de una escala.
const DESLIZADOR: Record<string, Record<string, string>> = {
  lujo_accesible: { E2: 'cercana_exclusiva' }, calma_energia: { E2: 'tranquila_energica' }, diversion_seria: { E2: 'seria_divertida' },
  trato_formal: { G2: 'formal_casual' }, destacar_color_comun: { D3: 'encajar_destacar' },
};

export function Contradicciones() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const mantener = useApp((s) => s.mantenerContradiccion);
  const lista = analisis.contradicciones;
  const mantenidas = new Set(proyecto.contradiccionesMantenidas ?? []);
  if (lista.length === 0) return <p className="flex items-center gap-2"><IconoCheck className="text-exito" /> {t('diagnostico.sinContradicciones')}</p>;

  const respuestaDe = (c: Contradiccion, id: string) => {
    const p = preguntaPorId.get(id)!;
    if (id === 'E4' && c.datos?.principal) return `${nombreArq(c.datos.principal)} + ${nombreArq(c.datos.secundario)}`;
    const v = analisis.efectivas[id]?.valor ?? valorDe(proyecto.respuestas, id);
    const desl = DESLIZADOR[c.id]?.[id];
    return desl ? resumenDeslizador(p, v as ValorDeslizadores, desl) : resumenRespuesta(p, v);
  };
  const datos = (c: Contradiccion) => {
    const d = { ...(c.datos ?? {}) };
    if (c.id === 'tension_arquetipos') { d.principal = nombreArq(d.principal); d.secundario = nombreArq(d.secundario); }
    if (c.id === 'destacar_color_comun') d.origen = t(d.origen === 'D2' ? 'contradiccion.destacar_color_comun.origenD2' : 'contradiccion.destacar_color_comun.origenNicho');
    if (c.id === 'trato_formal') d.trato = resumenRespuesta(preguntaPorId.get('G1')!, d.trato);
    return d;
  };

  return (
    <ul className="space-y-4">
      {lista.map((c) => {
        const decidida = mantenidas.has(c.id);
        return (
          <li key={c.id} className={`rounded-xl border-l-4 p-4 ${decidida ? 'border-borde-fuerte bg-superficie' : 'border-aviso bg-aviso-suave'}`}>
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              {decidida ? <IconoCheck className="shrink-0 text-exito" /> : <IconoAlerta className="shrink-0 text-aviso" />}
              {t(`contradiccion.${c.id}.titulo`)}
            </h3>
            {decidida ? (
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <p>{t('diagnostico.mantenida')}</p>
                <Boton variante="fantasma" onClick={() => mantener(proyecto.id, c.id, false)}>{t('diagnostico.revisarDeNuevo')}</Boton>
              </div>
            ) : (
              <>
                <p className="mt-1">{t(`contradiccion.${c.id}.texto`, datos(c))}</p>
                {c.id === 'destacar_color_comun' && c.datos && (
                  <div className="mt-2 flex flex-wrap gap-4"><Muestra hex={c.datos.obligatorio} tamano="sm" /><Muestra hex={c.datos.comun} tamano="sm" /></div>
                )}
                <p className="mt-3 font-semibold">{t('diagnostico.enTension')}</p>
                <ul className="mt-1 space-y-1">
                  {c.preguntas.map((id) => (
                    <li key={id}><Link to={rutaAjuste(proyecto.id, id)}>{id} · {preguntaPorId.get(id)?.titulo}</Link>: {respuestaDe(c, id)}</li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Boton onClick={() => mantener(proyecto.id, c.id, true)}>{t('diagnostico.mantener')}</Boton>
                  {c.preguntas.map((id) => (
                    <BotonLink key={id} to={rutaAjuste(proyecto.id, id)} variante="fantasma">{t('diagnostico.ajustarPregunta', { pregunta: id })}</BotonLink>
                  ))}
                </div>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
