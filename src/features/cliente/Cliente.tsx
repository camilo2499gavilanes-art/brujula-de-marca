// Lo que ve el cliente: la invitación (/cliente/:datos), las preguntas (/c/:id/:pid) y el agradecimiento con el envío (/c/:id/listo).
// No ve el diagnóstico ni las propuestas: eso lo prepara el consultor con sus respuestas.
import { useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useNavigate, useParams } from 'react-router';
import { ModoClienteContexto, ProyectoContexto, TratoContexto, useProyecto, useT } from '../../app/contexto';
import { useApp } from '../../store/store';
import { useAnalisis } from '../../store/useAnalisis';
import { valorDe } from '../../engine/recorrido';
import { Aviso, Boton, BotonLink, claseBoton, Tarjeta, Titulo } from '../../ui/componentes';
import { IconoDescargar, IconoFlechaDer } from '../../ui/Iconos';
import { descargarTexto } from '../export/descargar';
import {
  archivoRespuestas, avanceCliente, baseActual, codificarDevolucion, leerInvitacion, MAX_ENLACE_WHATSAPP,
  preguntasDelCliente, respuestasParaEnviar, urlWhatsApp, type Devolucion, type Invitacion,
} from './enlace';
import type { ProyectoGuardado } from '../../types';

const fecha = (iso: string) => {
  try { return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso)); } catch { return iso; }
};

// ───────── Invitación ─────────

export function ClienteInvitacion() {
  const t = useT();
  const { datos = '' } = useParams();
  const [inv, setInv] = useState<Invitacion | null | undefined>(undefined);
  useEffect(() => {
    let vigente = true;
    setInv(undefined);
    leerInvitacion(datos).then((r) => { if (vigente) setInv(r); });
    return () => { vigente = false; };
  }, [datos]);
  if (inv === undefined) return <p role="status" className="text-texto-suave">{t('cliente.abriendo')}</p>;
  if (!inv) {
    return (
      <div className="max-w-xl space-y-4">
        <Titulo>{t('app.nombre')}</Titulo>
        <Aviso tipo="error" rol="alert">{t('cliente.enlaceDanado')}</Aviso>
      </div>
    );
  }
  return <TratoContexto.Provider value={inv.trato}><Bienvenida inv={inv} /></TratoContexto.Provider>;
}

function Bienvenida({ inv }: { inv: Invitacion }) {
  const t = useT();
  const navegar = useNavigate();
  const proyectos = useApp((s) => s.proyectos);
  const crear = useApp((s) => s.crearProyectoCliente);
  const [autorizo, setAutorizo] = useState(false);
  const [intento, setIntento] = useState(false);
  const existente = Object.values(proyectos).find((p) => p.invitacion?.idOrigen === inv.id);
  const marca = inv.nombre && !inv.sinNombre ? `«${inv.nombre}»` : t('cliente.marcaSinNombre');
  const consultor = inv.consultor || t('cliente.consultorGenerico');
  // Cuántas preguntas le tocan: las del recorrido (según duración y etapa) sin la configuración.
  const total = preguntasDelCliente({ duracion: inv.duracion, respuestas: inv.etapa ? { A3: { preguntaId: 'A3', valor: inv.etapa, actualizada: '' } } : {} }).length;

  function empezar() {
    if (!autorizo) { setIntento(true); requestAnimationFrame(() => document.getElementById('autorizo')?.focus()); return; }
    navegar(`/c/${crear(inv)}`, { replace: true });
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Titulo>{t('cliente.titulo')}</Titulo>
      <p className="text-lg">{inv.consultor ? t('cliente.invita', { consultor: inv.consultor, marca }) : t('cliente.invitaSinConsultor', { marca })}</p>
      {existente ? (
        <ClienteYaEmpezo p={existente} />
      ) : (
        <>
          <p>{t('cliente.cuantas', { n: total, tiempo: t(`cliente.tiempo.${inv.duracion}`) })} {t('cliente.pausa')}</p>
          <Tarjeta as="section" className="space-y-3">
            <h2 className="text-lg font-semibold">{t('cliente.privacidadTitulo')}</h2>
            <p>{t('cliente.privacidad', { consultor })}</p>
            <label className="flex items-start gap-3">
              <input id="autorizo" type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[var(--acento)]" checked={autorizo}
                aria-describedby={intento && !autorizo ? 'autorizo-falta' : undefined} onChange={(e) => setAutorizo(e.target.checked)} />
              <span>{t('cliente.autorizo', { consultor })}</span>
            </label>
            {intento && !autorizo && <div id="autorizo-falta"><Aviso tipo="error">{t('cliente.autorizoFalta')}</Aviso></div>}
          </Tarjeta>
          <Boton variante="primario" onClick={empezar}>{t('cliente.empezar')} <IconoFlechaDer /></Boton>
        </>
      )}
    </div>
  );
}

function ClienteYaEmpezo({ p }: { p: ProyectoGuardado }) {
  const t = useT();
  const avance = avanceCliente(p);
  return (
    <div className="space-y-4">
      <p>{t('cliente.yaEmpezaste', { n: avance.respondidas, total: avance.total })}</p>
      {p.invitacion?.enviado && <Aviso tipo="info">{t('cliente.yaEnviaste', { fecha: fecha(p.invitacion.enviado) })}</Aviso>}
      <div className="flex flex-wrap gap-3">
        <BotonLink to={`/c/${p.id}`} variante="primario">{t('cliente.continuar')} <IconoFlechaDer /></BotonLink>
        {avance.respondidas > 0 && <BotonLink to={`/c/${p.id}/listo`}>{t('cliente.irEnviar')}</BotonLink>}
      </div>
    </div>
  );
}

// ───────── Recorrido del cliente ─────────

export function ClienteLayout() {
  const { id = '' } = useParams();
  const proyecto = useApp((s) => s.proyectos[id]);
  if (!proyecto?.invitacion) return <ClienteNoEncontrado />;
  return (
    <TratoContexto.Provider value={proyecto.tratoInterfaz}>
      <ModoClienteContexto.Provider value>
        <ConProyectoCliente proyecto={proyecto} />
      </ModoClienteContexto.Provider>
    </TratoContexto.Provider>
  );
}

function ClienteNoEncontrado() {
  const t = useT();
  return (
    <div className="max-w-xl space-y-4">
      <Titulo>{t('app.nombre')}</Titulo>
      <p>{t('cliente.noEncontrado')}</p>
    </div>
  );
}

function ConProyectoCliente({ proyecto }: { proyecto: ProyectoGuardado }) {
  const analisis = useAnalisis(proyecto);
  const t = useT();
  return (
    <ProyectoContexto.Provider value={{ proyecto, analisis }}>
      <p className="mb-6 text-lg font-semibold">{t('cliente.encabezado', { marca: proyecto.nombre || t('inicio.sinNombre') })}</p>
      <Outlet />
    </ProyectoContexto.Provider>
  );
}

export function ClienteGracias() {
  const t = useT();
  const { proyecto: p } = useProyecto();
  const marcarEnviado = useApp((s) => s.marcarEnviado);
  const [enlace, setEnlace] = useState<{ url: string; datos: string } | null>(null);
  const [copia, setCopia] = useState<'ok' | 'error' | null>(null);
  const avance = avanceCliente(p);
  const consultor = p.invitacion?.consultor || t('cliente.consultorGenerico');
  const respuestas = useMemo(() => respuestasParaEnviar(p), [p]);

  const idOrigen = p.invitacion?.idOrigen ?? '';
  useEffect(() => {
    let vigente = true;
    const etapa = valorDe(p.respuestas, 'A3');
    const dev: Devolucion = {
      id: idOrigen, nombre: p.nombre, nicho: p.nicho, ...(typeof etapa === 'string' ? { etapa } : {}),
      duracion: p.duracion, trato: p.tratoInterfaz, enviado: new Date().toISOString(), respuestas,
    };
    codificarDevolucion(dev).then((datos) => { if (vigente) setEnlace({ datos, url: `${baseActual()}#/respuestas/${datos}` }); });
    return () => { vigente = false; };
  }, [idOrigen, p.nombre, p.nicho, p.duracion, p.tratoInterfaz, p.respuestas, respuestas]);

  if (avance.respondidas === 0) return <Navigate to=".." replace />;
  const marca = p.nombre ? `«${p.nombre}»` : t('cliente.miMarca');
  const mensaje = enlace
    ? (p.invitacion?.consultor ? t('cliente.mensaje', { consultor: p.invitacion.consultor, marca, enlace: enlace.url }) : t('cliente.mensajeSinConsultor', { marca, enlace: enlace.url }))
    : '';
  const largo = !!enlace && enlace.url.length > MAX_ENLACE_WHATSAPP;
  const faltan = avance.total - avance.respondidas;

  function descargar() {
    if (!enlace) return;
    descargarTexto(archivoRespuestas(enlace.datos), `respuestas-${(p.nombre || 'marca').normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}.json`, 'application/json');
    marcarEnviado(p.id);
  }
  async function copiar() {
    if (!enlace) return;
    try { await navigator.clipboard.writeText(enlace.url); setCopia('ok'); marcarEnviado(p.id); } catch { setCopia('error'); }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Titulo>{t('cliente.graciasTitulo')}</Titulo>
      <p className="text-lg">{t('cliente.gracias', { consultor })}</p>
      <p>{t('cliente.conteo', { n: avance.respondidas, total: avance.total })}</p>
      {faltan > 0 && (
        <Aviso tipo="info">
          <p>{t('cliente.faltan', { n: faltan })}</p>
          <BotonLink to=".." className="mt-2">{t('cliente.volverPreguntas')}</BotonLink>
        </Aviso>
      )}
      {!enlace ? <p role="status" className="text-texto-suave">{t('cliente.generando')}</p> : (
        <section className="space-y-4" aria-label={t('cliente.enviarTitulo')}>
          {largo && <Aviso tipo="aviso">{t('cliente.muyLargo')}</Aviso>}
          <div className="flex flex-wrap gap-3">
            {!largo && (
              <a href={urlWhatsApp(mensaje)} target="_blank" rel="noopener noreferrer" onClick={() => marcarEnviado(p.id)}
                className={claseBoton('primario', 'hover:text-sobre-acento')}>
                {t('cliente.enviarWhatsApp')}
              </a>
            )}
            {!largo && <Boton onClick={copiar}>{t('cliente.copiarEnlace')}</Boton>}
            <Boton variante={largo ? 'primario' : 'secundario'} onClick={descargar}><IconoDescargar /> {t('cliente.descargarArchivo')}</Boton>
          </div>
          <div role="status">
            {copia === 'ok' && <Aviso tipo="exito">{t('cliente.copiado')}</Aviso>}
            {copia === 'error' && <Aviso tipo="error">{t('cliente.noCopiado')}</Aviso>}
          </div>
          {!largo && (
            <label className="block">
              <span className="font-medium">{t('cliente.enlaceLabel')}</span>
              <input readOnly value={enlace.url} onFocus={(e) => e.currentTarget.select()}
                className="mt-1 min-h-11 w-full rounded-lg border border-borde-fuerte bg-superficie px-3 font-mono text-base" />
            </label>
          )}
          <p className="text-texto-suave">{t('cliente.enviadoNota', { consultor })}</p>
          {p.invitacion?.enviado && <p className="text-texto-suave">{t('cliente.yaEnviaste', { fecha: fecha(p.invitacion.enviado) })}</p>}
        </section>
      )}
    </div>
  );
}
