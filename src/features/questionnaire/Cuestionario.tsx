import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { useModoCliente, useProyecto, useT } from '../../app/contexto';
import { PREGUNTAS_CONFIGURACION } from '../cliente/enlace';
import { nichoPorId, preguntaPorId } from '../../data';
import { estaRespondida, tieneValor, validarRespuesta, type Validacion } from '../../engine/recorrido';
import { useApp } from '../../store/store';
import { Aviso, Boton, BotonLink, Titulo } from '../../ui/componentes';
import { IconoFlechaDer, IconoFlechaIzq } from '../../ui/Iconos';
import { PanelEstudio } from '../studio/PanelEstudio';
import { Entrada } from './entradas';
import { Progreso } from './Progreso';
import { VistaPrevia } from './VistaPrevia';

/** /p/:id/preguntas → primera pregunta sin responder del recorrido (o el diagnóstico si ya terminó).
 *  En el enlace del cliente (/c/:id) → primera pendiente sin contar la configuración, o el agradecimiento. */
export function IrAPrimeraPendiente() {
  const { proyecto, analisis } = useProyecto();
  const cliente = useModoCliente();
  const recorrido = cliente ? analisis.recorrido.filter((p) => !PREGUNTAS_CONFIGURACION.includes(p.id)) : analisis.recorrido;
  const pendiente = recorrido.find((p) => !estaRespondida(p, proyecto.respuestas[p.id]));
  if (cliente) return <Navigate to={pendiente ? pendiente.id : 'listo'} replace />;
  return <Navigate to={pendiente ? pendiente.id : recorrido.length ? '../diagnostico' : 'A1'} replace />;
}

export function Cuestionario() {
  const { pid = '' } = useParams();
  const p = preguntaPorId.get(pid);
  const cliente = useModoCliente();
  if (!p || (cliente && PREGUNTAS_CONFIGURACION.includes(pid))) return <Navigate to=".." replace />;
  return <PantallaPregunta key={pid} pid={pid} />;
}

const VOLVER_PERMITIDO = ['diagnostico', 'color', 'tipografia', 'kit'] as const;

function PantallaPregunta({ pid }: { pid: string }) {
  const t = useT();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  // "Ajustar" desde un resultado vuelve a la pantalla de donde salió.
  const cliente = useModoCliente();
  const volverA = cliente ? undefined : VOLVER_PERMITIDO.find((v) => v === params.get('volver'));
  // Rutas: /p/:id/preguntas/:pid para el consultor y /c/:id/:pid para el cliente, que termina en el agradecimiento.
  const rutaPregunta = (id: string) => (cliente ? `../${id}` : `../preguntas/${id}`);
  const rutaFinal = cliente ? '../listo' : '../diagnostico';

  const { proyecto, analisis } = useProyecto();
  const responder = useApp((s) => s.responder);
  const marcarNoSe = useApp((s) => s.marcarNoSe);
  const p = preguntaPorId.get(pid)!;
  const respuesta = proyecto.respuestas[pid];
  const recorrido = cliente ? analisis.recorrido.filter((x) => !PREGUNTAS_CONFIGURACION.includes(x.id)) : analisis.recorrido;
  const indice = recorrido.findIndex((x) => x.id === pid);
  const nicho = nichoPorId.get(proyecto.nicho);
  const [intentado, setIntentado] = useState(false);
  const idTitulo = 'pregunta-titulo';

  const validaciones: Validacion[] = useMemo(() => (respuesta?.noSeAun ? [] : validarRespuesta(p, respuesta?.valor)), [p, respuesta]);
  const errores = intentado ? validaciones.filter((v) => v.tipo === 'error') : [];
  const avisos = validaciones.filter((v) => v.tipo === 'aviso' && tieneValor(p, respuesta?.valor));
  const supuesto = analisis.efectivas[pid]?.supuesto;

  useEffect(() => { document.getElementById(idTitulo)?.focus({ preventScroll: true }); }, [pid]);

  const cambiar = (valor: unknown) => responder(proyecto.id, pid, valor);
  const ejemplo = (nicho && p.ejemplosPorNicho?.[nicho.id]) ?? p.ejemploGeneral;
  const anterior = indice > 0 ? recorrido[indice - 1] : undefined;
  const siguiente = indice >= 0 ? recorrido[indice + 1] : undefined;
  const mitad = indice === Math.floor(recorrido.length / 2) && recorrido.length > 4;

  function avanzar() {
    if (validaciones.some((v) => v.tipo === 'error')) {
      setIntentado(true);
      requestAnimationFrame(() => document.getElementById('errores-pregunta')?.focus());
      return;
    }
    // Guardados implícitos: un deslizador sin mover queda en el centro; una lista múltiple vacía significa "ninguna".
    if (!respuesta && p.tipo === 'deslizador') cambiar(Object.fromEntries((p.deslizadores ?? []).map((d) => [d.id, 4])));
    if (!respuesta && p.tipo === 'multiple') cambiar([]);
    if (volverA) navegar(`../${volverA}`);
    else if (!siguiente) navegar(rutaFinal);
    else navegar(rutaPregunta(siguiente.id));
  }

  const modoEstudio = proyecto.modo === 'estudio' && !cliente;
  const delCliente = !cliente && proyecto.deCliente?.includes(pid);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
      <div className="min-w-0 space-y-6">
        <Progreso avance={analisis.avance} actual={p.bloque} indice={indice} total={recorrido.length} />
        {mitad && <Aviso tipo="info" rol="status">{t('cuestionario.mitad')}</Aviso>}

        <section aria-labelledby={idTitulo} className="space-y-5">
          <div>
            <p className="font-medium text-texto-suave">
              {t('cuestionario.bloque', { letra: p.bloque, nombre: t(`bloques.${p.bloque}`) })} · {p.id}
              {delCliente && <span className="ml-2 inline-block rounded-md bg-acento-suave px-2 text-texto">{t('enlaceCliente.marcaCliente')}</span>}
            </p>
            <Titulo id={idTitulo} className="mt-1 outline-none">{p.texto[proyecto.tratoInterfaz]}</Titulo>
          </div>

          {indice < 0 && <Aviso tipo="info">{t('cuestionario.fueraDelRecorrido')}</Aviso>}
          {supuesto && !respuesta && !cliente && <Aviso tipo="info">{t('diagnostico.supuestos', { nicho: nicho?.nombreCorto ?? '' })}</Aviso>}

          <details className="group rounded-xl border border-borde-suave bg-superficie">
            <summary className="flex min-h-11 cursor-pointer items-center px-4 font-medium text-acento underline underline-offset-2">{t('cuestionario.paraQue')}</summary>
            <p className="px-4 pb-4">{p.ayuda}</p>
          </details>

          {ejemplo && (
            <div className="rounded-xl border-l-4 border-acento bg-acento-suave px-4 py-3">
              <p className="font-semibold">{nicho && p.ejemplosPorNicho?.[nicho.id] ? t('cuestionario.ejemploNicho', { nicho: nicho.nombreCorto }) : t('cuestionario.ejemplo')}</p>
              <p>{ejemplo}</p>
            </div>
          )}

          {errores.length > 0 && (
            <div id="errores-pregunta" tabIndex={-1} className="outline-none">
              <Aviso tipo="error" rol="alert">
                <p className="font-semibold">{t('cuestionario.revisa')}</p>
                <ul className="mt-1 list-disc pl-5">{errores.map((e, i) => <li key={i}>{t(e.clave, e.datos)}</li>)}</ul>
              </Aviso>
            </div>
          )}

          <div className={respuesta?.noSeAun ? 'opacity-60' : ''}>
            <Entrada p={p} valor={respuesta?.valor} cambiar={cambiar} errores={errores} idTitulo={idTitulo} />
          </div>

          {avisos.map((a, i) => <Aviso key={i} tipo="aviso">{t(a.clave, a.datos)}</Aviso>)}

          {respuesta?.noSeAun ? (
            <Aviso tipo="info" rol="status">
              <p>{t('cuestionario.noSeActivo')}</p>
              <Boton variante="fantasma" className="mt-2 -ml-2" onClick={() => marcarNoSe(proyecto.id, pid, false)}>{t('cuestionario.quieroResponder')}</Boton>
            </Aviso>
          ) : (
            <Boton variante="fantasma" className="-ml-2" onClick={() => { marcarNoSe(proyecto.id, pid, true); setIntentado(false); }}>{t('cuestionario.noSe')}</Boton>
          )}
        </section>

        <nav aria-label={t('pasos.preguntas')} className="flex flex-wrap items-center justify-between gap-3 border-t border-borde-suave pt-5">
          {anterior && !volverA
            ? <BotonLink to={rutaPregunta(anterior.id)}><IconoFlechaIzq /> {t('cuestionario.anterior')}</BotonLink>
            : <span />}
          <div className="flex flex-wrap gap-3">
            <Boton variante="primario" onClick={avanzar}>
              {volverA ? t(`cuestionario.volver.${volverA}`) : siguiente ? t('cuestionario.siguiente') : cliente ? t('cliente.terminar') : t('cuestionario.verDiagnostico')} <IconoFlechaDer />
            </Boton>
          </div>
        </nav>
        <p className="text-texto-suave">{t('cuestionario.guardadoSolo')}</p>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start" aria-label={modoEstudio ? t('estudio.titulo') : t('vistaPrevia.titulo')}>
        {modoEstudio ? <PanelEstudio preguntaId={pid} /> : <VistaPrevia />}
      </aside>
    </div>
  );
}
