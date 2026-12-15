// Lo que ve el consultor: armar y enviar el enlace (/p/:id/cliente) y recibir las respuestas que devuelve el cliente (/respuestas/:datos).
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { TratoContexto, useProyecto, useT } from '../../app/contexto';
import { useApp } from '../../store/store';
import { preguntaPorId } from '../../data';
import { Aviso, Boton, BotonLink, claseBoton, Subtitulo, Titulo } from '../../ui/componentes';
import { CodigoQr } from './CodigoQr';
import { baseActual, conflictosDe, enlaceInvitacion, leerDevolucion, urlWhatsApp, type Devolucion, type ModoMezcla, type ResumenMezcla } from './enlace';

const fecha = (iso: string) => {
  try { return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso)); } catch { return iso; }
};
const esLocal = (base: string) => {
  try { const u = new URL(base); return !/^https?:$/.test(u.protocol) || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname); } catch { return true; }
};

// ───────── Enlace para el cliente ─────────

export function EnlaceCliente() {
  const t = useT();
  const { proyecto: p } = useProyecto();
  const consultor = useApp((s) => s.ajustes.consultor).trim();
  const { state } = useLocation() as { state: { resumen?: ResumenMezcla } | null };
  const [url, setUrl] = useState('');
  const [copia, setCopia] = useState<'ok' | 'error' | null>(null);
  const base = baseActual();
  const etapa = p.respuestas.A3?.valor;

  useEffect(() => {
    let vigente = true;
    enlaceInvitacion(base, {
      id: p.id, nombre: p.nombre, sinNombre: !p.nombre, nicho: p.nicho, ...(typeof etapa === 'string' ? { etapa } : {}),
      duracion: p.duracion, trato: p.tratoInterfaz, ...(consultor ? { consultor } : {}),
    }).then((u) => { if (vigente) setUrl(u); });
    return () => { vigente = false; };
  }, [base, p.id, p.nombre, p.nicho, etapa, p.duracion, p.tratoInterfaz, consultor]);

  const marca = p.nombre ? `«${p.nombre}»` : t('cliente.marcaSinNombre');
  async function copiar() {
    try { await navigator.clipboard.writeText(url); setCopia('ok'); } catch { setCopia('error'); }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Titulo>{t('enlaceCliente.titulo')}</Titulo>
      {state?.resumen && (
        <Aviso tipo="exito" rol="status">
          <p>{t('enlaceCliente.guardado', { ...state.resumen })}</p>
          <BotonLink to="../diagnostico" className="mt-2">{t('enlaceCliente.verDiagnostico')}</BotonLink>
        </Aviso>
      )}
      <p className="text-lg">{t('enlaceCliente.intro')}</p>
      <p>{t('enlaceCliente.lleva', { duracion: t(`modo.${p.duracion}`), trato: t(`voz.trato.${p.tratoInterfaz}`) })}</p>
      {!consultor && (
        <Aviso tipo="info">
          <p>{t('enlaceCliente.sinConsultor')}</p>
          <BotonLink to="/ajustes" className="mt-2">{t('enlaceCliente.irAjustes')}</BotonLink>
        </Aviso>
      )}
      {esLocal(base) && <Aviso tipo="aviso">{t('enlaceCliente.baseLocal', { base })}</Aviso>}

      {url && (
        <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-4">
            <label className="block">
              <span className="font-medium">{t('enlaceCliente.enlace')}</span>
              <input readOnly value={url} onFocus={(e) => e.currentTarget.select()}
                className="mt-1 min-h-11 w-full rounded-lg border border-borde-fuerte bg-superficie px-3 font-mono text-base" />
            </label>
            <div className="flex flex-wrap gap-3">
              <a href={urlWhatsApp(t('enlaceCliente.mensaje', { marca, enlace: url }))} target="_blank" rel="noopener noreferrer"
                className={claseBoton('primario', 'hover:text-sobre-acento')}>{t('enlaceCliente.whatsapp')}</a>
              <Boton onClick={copiar}>{t('enlaceCliente.copiar')}</Boton>
            </div>
            <div role="status">
              {copia === 'ok' && <Aviso tipo="exito">{t('enlaceCliente.copiado')}</Aviso>}
              {copia === 'error' && <Aviso tipo="error">{t('enlaceCliente.noCopiado')}</Aviso>}
            </div>
          </div>
          <figure className="m-0 w-56 space-y-2">
            <CodigoQr texto={url} etiqueta={t('enlaceCliente.qrAlt')} />
            <figcaption className="text-texto-suave">{t('enlaceCliente.qr')}</figcaption>
          </figure>
        </div>
      )}

      <section className="space-y-2" aria-labelledby="como-vuelve">
        <Subtitulo id="como-vuelve">{t('enlaceCliente.vueltaTitulo')}</Subtitulo>
        <p>{t('enlaceCliente.comoVuelve')}</p>
        {p.clienteRecibido && <p className="text-texto-suave">{t('enlaceCliente.recibido', { fecha: fecha(p.clienteRecibido), n: p.deCliente?.length ?? 0 })}</p>}
      </section>
    </div>
  );
}

// ───────── Recibir respuestas ─────────

export function RecibirRespuestas() {
  const t = useT();
  const { datos = '' } = useParams();
  const [dev, setDev] = useState<Devolucion | null | undefined>(undefined);
  useEffect(() => {
    let vigente = true;
    setDev(undefined);
    leerDevolucion(datos).then((r) => { if (vigente) setDev(r); });
    return () => { vigente = false; };
  }, [datos]);
  if (dev === undefined) return <p role="status" className="text-texto-suave">{t('recibir.leyendo')}</p>;
  if (!dev) {
    return (
      <div className="max-w-xl space-y-4">
        <Titulo>{t('recibir.titulo')}</Titulo>
        <Aviso tipo="error" rol="alert">{t('recibir.danado')}</Aviso>
        <BotonLink to="/">{t('recibir.volver')}</BotonLink>
      </div>
    );
  }
  return <Recepcion dev={dev} />;
}

// El trato sale del proyecto (o del enlace si el proyecto no está): el proveedor va afuera para que useT lo lea.
function Recepcion({ dev }: { dev: Devolucion }) {
  const proyecto = useApp((s) => s.proyectos[dev.id]);
  const trato = proyecto && !proyecto.invitacion ? proyecto.tratoInterfaz : dev.trato;
  return <TratoContexto.Provider value={trato}><RecepcionContenido dev={dev} /></TratoContexto.Provider>;
}

function RecepcionContenido({ dev }: { dev: Devolucion }) {
  const t = useT();
  const navegar = useNavigate();
  const proyecto = useApp((s) => s.proyectos[dev.id]);
  const recibir = useApp((s) => s.recibirRespuestas);
  const crearDesde = useApp((s) => s.crearDesdeRespuestas);
  const existe = proyecto && !proyecto.invitacion ? proyecto : undefined;
  const conflictos = useMemo(() => (existe ? conflictosDe(existe, dev) : []), [existe, dev]);
  const total = Object.keys(dev.respuestas).length;
  const pendientes = Object.values(dev.respuestas).filter((r) => r.noSe).length;
  const marca = dev.nombre || t('inicio.sinNombre');

  function guardar(modo: ModoMezcla) {
    const id = existe ? existe.id : crearDesde(dev);
    const resumen = existe ? recibir(id, dev, modo) : null;
    navegar(`/p/${id}/cliente`, { state: resumen ? { resumen } : null });
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Titulo>{t('recibir.titulo')}</Titulo>
      <p className="text-lg">{t('recibir.llegaron', { n: total, marca, fecha: fecha(dev.enviado) })}</p>
      {pendientes > 0 && <p>{t('recibir.pendientes', { n: pendientes })}</p>}
      {existe ? (
        conflictos.length === 0 ? (
          <>
            <p>{t('recibir.sinConflictos')}</p>
            <Boton variante="primario" onClick={() => guardar('faltantes')}>{t('recibir.guardar')}</Boton>
          </>
        ) : (
          <>
            <p>{t('recibir.conflictos', { n: conflictos.length })}</p>
            <ul className="list-disc space-y-1 pl-5">
              {conflictos.map((pid) => <li key={pid}><span className="font-medium">{pid}</span> · {preguntaPorId.get(pid)?.texto[existe.tratoInterfaz]}</li>)}
            </ul>
            <div className="flex flex-wrap gap-3">
              <Boton variante="primario" onClick={() => guardar('reemplazar')}>{t('recibir.reemplazar', { n: conflictos.length })}</Boton>
              <Boton onClick={() => guardar('faltantes')}>{t('recibir.faltantes')}</Boton>
            </div>
          </>
        )
      ) : (
        <>
          <Aviso tipo="info">{t('recibir.noEsta', { marca })}</Aviso>
          <Boton variante="primario" onClick={() => guardar('reemplazar')}>{t('recibir.crear')}</Boton>
        </>
      )}
      <p className="text-texto-suave">{t('recibir.esCliente')}</p>
      <BotonLink to="/" variante="fantasma">{t('recibir.volver')}</BotonLink>
    </div>
  );
}
