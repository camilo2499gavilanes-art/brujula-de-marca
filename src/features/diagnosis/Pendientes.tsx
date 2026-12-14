// Lista de tareas pendientes: "Aún no lo sé", preguntas sin responder y supuestos del modo Exprés.
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { nichoPorId, preguntaPorId } from '../../data';
import { idsSupuestos } from '../../engine/defaults';
import { estaRespondida, valorDe } from '../../engine/recorrido';
import { Aviso } from '../../ui/componentes';
import { resumenRespuesta } from '../questionnaire/resumen';
import { rutaAjuste } from './Origen';
import type { ValorCompetidores, ValorUnicidad } from '../../types';

export function Pendientes() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const noSe = analisis.recorrido.filter((p) => proyecto.respuestas[p.id]?.noSeAun);
  // Los supuestos son, por definición, preguntas fuera del recorrido Exprés: se listan todos.
  const supuestos = idsSupuestos(analisis.efectivas);
  const sinResponder = analisis.recorrido.filter((p) => !p.id.startsWith('A') && !proyecto.respuestas[p.id]?.noSeAun && !supuestos.includes(p.id) && !estaRespondida(p, proyecto.respuestas[p.id]));
  // Prueba de unicidad (D4): si alguna marca competidora también podría decirla, es tarea pendiente.
  const d4 = valorDe(proyecto.respuestas, 'D4') as ValorUnicidad | undefined;
  const nombresD1 = ((valorDe(proyecto.respuestas, 'D1') as ValorCompetidores | undefined)?.competidores ?? []).map((c) => c.nombre.trim()).filter(Boolean);
  const comparten = d4 ? Object.entries(d4.pruebas ?? {}).filter(([n, si]) => si && (nombresD1.length === 0 || nombresD1.includes(n))).map(([n]) => n) : [];
  const nada = !noSe.length && !sinResponder.length && !supuestos.length && !comparten.length;
  if (nada) return <p>{t('diagnostico.sinPendientes')}</p>;

  const enlace = (id: string, extra?: string) => (
    <li key={id}><Link to={rutaAjuste(proyecto.id, id)} className="inline-block py-1">{id} · {preguntaPorId.get(id)?.titulo}</Link>{extra && <span className="text-texto-suave">: {extra}</span>}</li>
  );
  return (
    <div className="space-y-5">
      {comparten.length > 0 && <Aviso tipo="aviso">{t('diagnostico.unicidadCompartida', { competidores: comparten.join(', ') })} <Link to={rutaAjuste(proyecto.id, 'D4')}>{t('diagnostico.ajustarPregunta', { pregunta: 'D4' })}</Link></Aviso>}
      {noSe.length > 0 && (<div><h3 className="font-semibold">{t('diagnostico.noSe')}</h3><ul className="mt-1 list-disc pl-5">{noSe.map((p) => enlace(p.id))}</ul></div>)}
      {sinResponder.length > 0 && (<div><h3 className="font-semibold">{t('diagnostico.sinResponder')}</h3><ul className="mt-1 list-disc pl-5">{sinResponder.map((p) => enlace(p.id))}</ul></div>)}
      {supuestos.length > 0 && (
        <div>
          <h3 className="font-semibold">{t('diagnostico.supuestos', { nicho: nichoPorId.get(proyecto.nicho)?.nombreCorto ?? t('inicio.sinNicho') })}</h3>
          <ul className="mt-1 list-disc pl-5">{supuestos.map((id) => enlace(id, resumenRespuesta(preguntaPorId.get(id)!, analisis.efectivas[id]?.valor)))}</ul>
        </div>
      )}
    </div>
  );
}
