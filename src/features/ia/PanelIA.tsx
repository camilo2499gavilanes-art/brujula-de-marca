// Propuestas con IA para un texto de marca o ideas de nombre: aviso antes del primer pedido, pedido con la clave de la persona
// o copiar y pegar, y las propuestas revisadas al lado de la versión de plantilla. Solo se guarda lo que la persona acepta.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useProyecto, useT } from '../../app/contexto';
import { armarPedido, contextoDePedido, modeloPorId, propuestasDe, type ClaveIA, type Problema, type Propuesta } from '../../engine/ia';
import { iaDe, useApp } from '../../store/store';
import { Aviso, Boton, BotonLink } from '../../ui/componentes';
import { IconoCheck, IconoError } from '../../ui/Iconos';
import { pedirAClaude, type ErrorIA } from './cliente';
import { useClave } from './clave';

type Estado =
  | { fase: 'listo' }
  | { fase: 'pidiendo' }
  | { fase: 'error'; error: ErrorIA }
  | { fase: 'resultado'; propuestas: Propuesta[]; origen: 'api' | 'pegada'; respaldo: boolean };

export function PanelIA({ claveTexto, nombre, plantilla, alUsar, alEditar, alCerrar }: {
  claveTexto: ClaveIA;
  /** Nombre de lo que se pide, para el título ("Bio de Instagram", "Ideas de nombre"). */
  nombre: string;
  /** La versión de plantilla, que se muestra al lado (vacía en las ideas de nombre). */
  plantilla: string;
  /** Guarda la propuesta aceptada. */
  alUsar: (propuesta: string) => void;
  /** Abre el editor con esta propuesta (si el texto tiene editor). */
  alEditar?: (propuesta: string) => void;
  /** usado: true si la persona guardó una propuesta. */
  alCerrar: (usado?: boolean) => void;
}) {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const ajustes = useApp((s) => s.ajustes);
  const cambiar = useApp((s) => s.cambiarAjustes);
  const ia = iaDe(ajustes);
  const clave = useClave();
  const modelo = modeloPorId(ia.modelo);
  const [copiarEstaVez, setCopiarEstaVez] = useState(false);
  const modo = ia.modo === 'copiar' || copiarEstaVez ? 'copiar' : 'clave';
  const [estado, setEstado] = useState<Estado>({ fase: 'listo' });
  const [respuesta, setRespuesta] = useState('');
  const [faltaRespuesta, setFaltaRespuesta] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const control = useRef<AbortController | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const idTitulo = useId();
  const idRespuesta = useId();
  const idPedido = useId();

  const ctx = useMemo(
    () => contextoDePedido({ nombre: proyecto.nombre, nicho: proyecto.nicho, efectivas: analisis.efectivas }, analisis, claveTexto, plantilla,
      proyecto.esloganElegido, ajustes.mostrarPasion),
    [proyecto.nombre, proyecto.nicho, proyecto.esloganElegido, analisis, claveTexto, plantilla, ajustes.mostrarPasion],
  );
  const pedido = useMemo(() => armarPedido(ctx), [ctx]);

  useEffect(() => { titulo.current?.focus(); }, []);
  useEffect(() => () => control.current?.abort(), []);
  useEffect(() => { if (!copiado) return; const id = setTimeout(() => setCopiado(false), 2500); return () => clearTimeout(id); }, [copiado]);

  async function pedir() {
    control.current?.abort();
    const c = new AbortController();
    control.current = c;
    setEstado({ fase: 'pidiendo' });
    const r = await pedirAClaude({ clave, modelo: modelo.id, sistema: pedido.sistema, usuario: pedido.usuario, signal: c.signal });
    if (control.current !== c) return;
    control.current = null;
    if (!r.ok) { setEstado({ fase: 'error', error: r.error }); return; }
    const propuestas = propuestasDe(r.texto, ctx);
    setEstado(propuestas.length
      ? { fase: 'resultado', propuestas, origen: 'api', respaldo: r.modelo !== modelo.modelo }
      : { fase: 'error', error: 'vacio' });
  }
  const cancelar = () => { control.current?.abort(); control.current = null; setEstado({ fase: 'error', error: 'cancelado' }); };

  function revisarPegada() {
    if (!respuesta.trim()) { setFaltaRespuesta(true); return; }
    setFaltaRespuesta(false);
    setEstado({ fase: 'resultado', propuestas: propuestasDe(respuesta, ctx), origen: 'pegada', respaldo: false });
  }

  const copiarPedido = () => { navigator.clipboard?.writeText(pedido.completo).then(() => setCopiado(true), () => setCopiado(false)); };
  const usar = (propuesta: string) => { alUsar(propuesta); alCerrar(true); };

  const encabezado = (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h4 id={idTitulo} ref={titulo} tabIndex={-1} className="text-lg font-semibold">{t('ia.titulo', { nombre })}</h4>
      <Boton variante="fantasma" onClick={() => alCerrar()}>{t('ia.cerrar')}</Boton>
    </div>
  );
  const envia = (
    <ul className="list-disc space-y-1 pl-5">
      <li>{t('ia.envia')}</li>
      <li>{t('ia.autorizacion')}</li>
      <li>{t('ia.copiarPrivado')}</li>
    </ul>
  );

  return (
    <section aria-labelledby={idTitulo} data-panel-ia className="@container mt-3 space-y-3 rounded-lg border border-borde-fuerte bg-superficie-2 p-3 sm:p-4">
      {encabezado}

      {!ia.avisoAceptado ? (
        <div className="space-y-3">
          <p className="font-semibold">{t('ia.avisoTitulo')}</p>
          {envia}
          <Boton variante="primario" onClick={() => cambiar({ ia: { ...ia, avisoAceptado: new Date().toISOString() } })}>{t('ia.avisoAceptar')}</Boton>
        </div>
      ) : estado.fase === 'resultado' ? (
        <Resultado esNombre={claveTexto === 'nombre'} plantilla={plantilla} estado={estado} modeloNombre={modelo.nombre} ctxTrato={ctx.voz.trato} usar={usar} editarCon={alEditar}
          otra={() => { if (estado.origen === 'api') void pedir(); else { setRespuesta(''); setEstado({ fase: 'listo' }); } }} />
      ) : modo === 'clave' && !clave ? (
        <div className="space-y-3">
          <Aviso>{t('ia.sinClave')}</Aviso>
          <div className="flex flex-wrap gap-2">
            <BotonLink to="/ajustes" variante="primario">{t('ia.irAjustes')}</BotonLink>
            <Boton onClick={() => setCopiarEstaVez(true)}>{t('ia.copiarEstaVez')}</Boton>
          </div>
        </div>
      ) : modo === 'clave' ? (
        <div className="space-y-3">
          <p className="text-texto-suave">{t('ia.cobro')}</p>
          <div className="flex flex-wrap items-center gap-2">
            {estado.fase === 'pidiendo'
              ? <Boton onClick={cancelar}>{t('ia.cancelar')}</Boton>
              : <Boton variante="primario" onClick={() => void pedir()}>{t('ia.pedir', { modelo: modelo.nombre })}</Boton>}
            <p role="status" className="min-h-6">{estado.fase === 'pidiendo' ? t('ia.pidiendo', { modelo: modelo.nombre }) : ''}</p>
          </div>
          {estado.fase === 'error' && <ErrorPedido error={estado.error} />}
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center">{t('ia.verPedido')}</summary>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-borde-suave bg-superficie p-3 font-sans">{pedido.completo}</pre>
          </details>
        </div>
      ) : (
        <div className="space-y-3">
          <p>{t('ia.pasos')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Boton variante="primario" onClick={copiarPedido}>{t('ia.copiarPedido')}</Boton>
            <span role="status" className="inline-flex min-h-11 items-center text-exito">{copiado ? t('ia.pedidoCopiado') : ''}</span>
          </div>
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center">{t('ia.verPedido')}</summary>
            <label htmlFor={idPedido} className="sr-only">{t('ia.pedidoCampo')}</label>
            <textarea id={idPedido} readOnly value={pedido.completo} rows={10} onFocus={(e) => e.currentTarget.select()}
              className="mt-2 w-full rounded-lg border border-borde-suave bg-superficie p-3" />
          </details>
          <div>
            <label htmlFor={idRespuesta} className="block font-semibold">{t('ia.respuestaCampo')}</label>
            <textarea id={idRespuesta} value={respuesta} rows={6} onChange={(e) => { setRespuesta(e.target.value); setFaltaRespuesta(false); }}
              aria-invalid={faltaRespuesta || undefined} aria-describedby={faltaRespuesta ? `${idRespuesta}-error` : undefined}
              className="mt-1 w-full rounded-lg border border-borde-fuerte bg-superficie p-3" />
            {faltaRespuesta && <div className="mt-2"><Aviso tipo="error" rol="alert" id={`${idRespuesta}-error`}>{t('ia.respuestaVacia')}</Aviso></div>}
          </div>
          <Boton variante="primario" onClick={revisarPegada}>{t('ia.revisar')}</Boton>
        </div>
      )}
    </section>
  );
}

function ErrorPedido({ error }: { error: ErrorIA }) {
  const t = useT();
  return <Aviso tipo={error === 'cancelado' ? 'info' : 'error'} rol="alert">{t(`ia.error.${error}`)}</Aviso>;
}

function Resultado({ esNombre, plantilla, estado, modeloNombre, ctxTrato, usar, editarCon, otra }: {
  esNombre: boolean;
  plantilla: string;
  estado: Extract<Estado, { fase: 'resultado' }>;
  modeloNombre: string;
  ctxTrato: string;
  usar: (s: string) => void;
  editarCon?: (s: string) => void;
  otra: () => void;
}) {
  const t = useT();
  const mensaje = (p: Problema) => {
    switch (p.tipo) {
      case 'trato': return t('ia.problema.trato', { palabra: p.palabra, trato: t(`voz.trato.${ctxTrato}`) });
      case 'cifra': return t('ia.problema.cifra', { cifra: p.cifra });
      case 'promesa': return t('ia.problema.promesa', { palabra: p.palabra });
      case 'vacio': return t('ia.problema.vacio');
      case 'competidor': return t('ia.problema.competidor', { nombre: p.nombre });
      default: return t(`ia.problema.${p.tipo}`, { n: p.n, max: p.max });
    }
  };
  return (
    <div className="space-y-3">
      <div className="grid items-start gap-3 @xl:grid-cols-2">
        <div data-plantilla className="rounded-lg border border-borde-suave bg-superficie p-3">
          <p className="font-semibold">{t('ia.plantilla')}</p>
          {esNombre ? <p className="mt-1">{t('ia.nombres.sinPlantilla')}</p>
            : plantilla ? <p lang="es" className="mt-1 whitespace-pre-line">{plantilla}</p>
            : <p className="mt-1 text-texto-suave">{t('ia.plantillaVacia')}</p>}
          <p className="mt-2 text-texto-suave">{t(esNombre ? 'ia.nombres.sic' : 'ia.plantillaNota')}</p>
        </div>
        <div>
          <p className="font-semibold">{estado.origen === 'api' ? t('ia.propuestas', { modelo: modeloNombre }) : t('ia.propuestasPegadas')}</p>
          {estado.respaldo && <p className="text-texto-suave">{t('ia.respaldo')}</p>}
          {estado.propuestas.length === 0 && <div className="mt-2"><Aviso tipo="aviso" rol="alert">{t('ia.sinOpciones')}</Aviso></div>}
          <ol className="mt-2 space-y-3">
            {estado.propuestas.map((p, i) => {
              const ok = p.problemas.length === 0;
              const opcion = t('ia.opcion', { n: i + 1 });
              return (
                <li key={`${i}-${p.texto}`} data-propuesta data-revisada={ok ? 'si' : 'no'} className="rounded-lg border border-borde-suave bg-superficie p-3">
                  <p className="text-texto-suave">{opcion}</p>
                  <p lang="es" className="whitespace-pre-line">{p.texto}</p>
                  {ok ? (
                    <p className="mt-2 flex items-start gap-2"><IconoCheck className="mt-0.5 shrink-0 text-exito" />{t(esNombre ? 'ia.nombres.revisada' : 'ia.revisada')}</p>
                  ) : (
                    <ul className="mt-2 space-y-1">
                      {p.problemas.map((x, j) => (
                        <li key={j} className="flex items-start gap-2"><IconoError className="mt-0.5 shrink-0 text-error" />{mensaje(x)}</li>
                      ))}
                      <li className="text-texto-suave">{t(editarCon ? 'ia.conProblemas' : 'ia.nombres.conProblemas')}</li>
                    </ul>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ok && <Boton variante="primario" onClick={() => usar(p.texto)}>{t(esNombre ? 'ia.nombres.usar' : 'ia.usar')}<span className="sr-only"> ({opcion})</span></Boton>}
                    {editarCon && <Boton onClick={() => editarCon(p.texto)}>{t('ia.editarAntes')}<span className="sr-only"> ({opcion})</span></Boton>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <Boton onClick={otra}>{estado.origen === 'api' ? t('ia.pedirOtras') : t('ia.pegarOtra')}</Boton>
    </div>
  );
}
