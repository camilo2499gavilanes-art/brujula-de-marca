// Calibración de los motores (Fase 3, bloque 3): cada valor inicial del brief o de la app, con su rango, su origen y
// «Volver a…». Vale para toda la biblioteca. A la derecha (abajo en el celular), un proyecto antes y después.
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useT, useTrato } from '../../app/contexto';
import { ARQUETIPOS_DEF, CALIBRACION, DIMENSIONES_DEF, EMOCIONES, PALETAS, arquetipoPorId, preguntaPorId } from '../../data';
import {
  GRUPOS, PARAMETROS, SENALES, valorActual,
  type CampoEfecto, type GrupoParametro, type Parametro, type SenalCalibrable,
} from '../../engine/calibracion';
import { describirPunto } from '../../engine/colorTarget';
import { leerArchivo, serializarCalibracion } from '../../store/importar';
import { useApp } from '../../store/store';
import { useCalibrado } from '../../store/useAnalisis';
import { descargarTexto } from '../export/descargar';
import { Aviso, Boton, Muestra, Subtitulo, Tarjeta, Titulo } from '../../ui/componentes';
import { IconoCheck, IconoError, IconoInfo } from '../../ui/Iconos';
import { ASPECTOS, cambiosPorGrupo, compararConInicial, formatoValor, leerNumero, parametrosDeGrupo, type Aspecto, type ResumenProyecto } from './calibrar';
import type { Arquetipo, ProyectoGuardado } from '../../types';

interface Importada { valores: Record<string, number>; descartados: number }
type Mensaje = { tipo: 'exito' | 'error'; texto: string } | null;
const CALIBRACION_PREGUNTAS: string[] = CALIBRACION.efectos.preguntas;

const hoy = () => new Date().toISOString().slice(0, 10);
const idCampo = (clave: string) => `cal-${clave.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

export function Calibracion() {
  const t = useT();
  const calibracion = useApp((s) => s.calibracion);
  const reemplazar = useApp((s) => s.reemplazarCalibracion);
  const navegar = useNavigate();
  const { state } = useLocation() as { state: { importada?: Importada } | null };
  const [pendiente, setPendiente] = useState<Importada | null>(state?.importada ?? null);
  const [mensaje, setMensaje] = useState<Mensaje>(null);
  const [confirmarTodo, setConfirmarTodo] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);
  const cambios = Object.keys(calibracion.valores).length;
  const porGrupo = useMemo(() => cambiosPorGrupo(calibracion), [calibracion]);

  // El archivo que llega desde «Importar» de Proyectos se confirma aquí una sola vez: recargar no lo vuelve a ofrecer.
  useEffect(() => { if (state?.importada) navegar('/calibracion', { replace: true, state: null }); }, [state, navegar]);

  function exportar() {
    descargarTexto(serializarCalibracion(calibracion), `brujula-de-marca-calibracion-${hoy()}.json`, 'application/json');
    setMensaje({ tipo: 'exito', texto: t('calibracion.exportada') });
  }

  async function subir(f: File | undefined) {
    if (archivo.current) archivo.current.value = '';
    if (!f) return;
    setMensaje(null);
    const r = leerArchivo(await f.text());
    if (r.ok && r.tipo === 'calibracion') { setPendiente({ valores: r.calibracion.valores, descartados: r.descartados }); return; }
    const texto = !r.ok && r.error === 'noJson' ? t('importar.noJson')
      : !r.ok && r.error === 'versionNueva' ? t('calibracion.versionNueva', { version: r.version ?? '' })
      : t('calibracion.noEsCalibracion');
    setMensaje({ tipo: 'error', texto });
  }

  function aplicar() {
    if (!pendiente) return;
    reemplazar({ valores: pendiente.valores });
    setPendiente(null);
    setMensaje({ tipo: 'exito', texto: t('calibracion.aplicada') });
  }

  function volverTodo() {
    reemplazar({ valores: {} });
    setConfirmarTodo(false);
    setMensaje({ tipo: 'exito', texto: t('calibracion.volvioTodo') });
  }

  return (
    <div className="space-y-8">
      <section className="max-w-3xl space-y-3">
        <Titulo>{t('calibracion.titulo')}</Titulo>
        <p className="text-lg">{t('calibracion.intro')}</p>
        <p>{t('calibracion.respeta')}</p>
        <p className="font-semibold" aria-live="polite">{cambios ? t('calibracion.estado', { n: cambios }) : t('calibracion.sinCambios')}</p>
        <div className="flex flex-wrap gap-2">
          <Boton onClick={exportar}>{t('calibracion.exportar')}</Boton>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-borde-fuerte bg-superficie px-4 font-medium hover:bg-superficie-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--acento)] has-focus-visible:outline-solid">
            <input ref={archivo} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => subir(e.target.files?.[0])} />
            {t('calibracion.importar')}
          </label>
          {cambios > 0 && !confirmarTodo && <Boton variante="peligro" onClick={() => setConfirmarTodo(true)}>{t('calibracion.volverTodo')}</Boton>}
        </div>
        {confirmarTodo && (
          <Aviso tipo="aviso">
            <p>{t('calibracion.volverTodoPregunta', { n: cambios })}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Boton variante="peligro" onClick={volverTodo}>{t('calibracion.volverTodoSi')}</Boton>
              <Boton onClick={() => setConfirmarTodo(false)}>{t('calibracion.cancelar')}</Boton>
            </div>
          </Aviso>
        )}
        {pendiente && (
          <Aviso tipo="info">
            <h2 className="font-semibold">{t('calibracion.importadaTitulo')}</h2>
            <p>{t('calibracion.importadaTexto', { n: Object.keys(pendiente.valores).length, actual: cambios })}</p>
            {pendiente.descartados > 0 && <p className="mt-1">{t('calibracion.importadaDescartados', { n: pendiente.descartados })}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Boton variante="primario" onClick={aplicar}>{t('calibracion.aplicar')}</Boton>
              <Boton onClick={() => setPendiente(null)}>{t('calibracion.cancelar')}</Boton>
            </div>
          </Aviso>
        )}
        <div role="status">{mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}</div>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* En pantallas anchas la vista previa queda fija y se desplaza sola; tabIndex deja moverla con el teclado. */}
        <aside aria-labelledby="titulo-vista-previa" tabIndex={0} className="rounded-xl lg:sticky lg:top-4 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
          <VistaPrevia />
        </aside>
        <div className="space-y-3 lg:col-start-1 lg:row-start-1">
          {GRUPOS.map((g) => (
            <details key={g} className="group rounded-xl border border-borde-suave bg-superficie" data-grupo={g}>
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-lg font-semibold">
                <span>{t(`calibracion.grupos.${g}.titulo`)}</span>
                {porGrupo[g] > 0 && <Insignia>{t('calibracion.grupoCalibrados', { n: porGrupo[g] })}</Insignia>}
              </summary>
              <div className="border-t border-borde-suave px-4 pb-4 pt-3">
                <p className="text-texto-suave">{t(`calibracion.grupos.${g}.desc`)}</p>
                <Grupo grupo={g} />
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

function Insignia({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-acento bg-acento-suave px-2 text-base font-medium text-texto">
      <IconoCheck className="text-acento" width="1em" height="1em" />{children}
    </span>
  );
}

function Grupo({ grupo }: { grupo: GrupoParametro }) {
  const t = useT();
  if (grupo === 'emociones' || grupo === 'arquetipos') {
    const items = grupo === 'emociones'
      ? EMOCIONES.map((e) => ({ id: e.id, nombre: e.etiqueta, de: 'emocion' }))
      : ARQUETIPOS_DEF.map((a) => ({ id: a.id, nombre: a.nombre, de: 'arquetipo' }));
    return (
      <div className="mt-3 space-y-4">
        {items.map((it) => (
          <fieldset key={it.id} className="rounded-lg border border-borde-suave p-3">
            <legend className="px-1 font-semibold">{it.nombre}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {(['x', 'y', 'croma'] as const).map((eje) => {
                const p = PARAMETROS.find((x) => x.clave === `${it.de}.${it.id}.${eje}`)!;
                return <CampoValor key={eje} p={p} nombre={t(`calibracion.ejes.${eje}`)} nombreLargo={`${it.nombre}: ${t(`calibracion.ejes.${eje}`)}`} compacto />;
              })}
            </div>
          </fieldset>
        ))}
      </div>
    );
  }
  if (grupo === 'efectos') return <Efectos />;
  return (
    <div className="mt-1 divide-y divide-borde-suave">
      {parametrosDeGrupo(grupo).map((p) => (
        <CampoValor key={p.clave} p={p} nombre={t(`calibracion.param.${p.clave}.nombre`)} ayuda={t(`calibracion.param.${p.clave}.ayuda`)} />
      ))}
    </div>
  );
}

const NOMBRES_CAMPO: Record<CampoEfecto, (clave: string, t: ReturnType<typeof useT>) => string> = {
  personalidad: (c) => DIMENSIONES_DEF.find((d) => d.id === c)?.nombre ?? c,
  arquetipos: (c) => arquetipoPorId.get(c as Arquetipo)?.nombre ?? c,
  mapa: (c, t) => t(`calibracion.desplazamientos.${c}`),
  bonusFamilias: (c) => PALETAS.find((f) => f.id === c)?.nombre ?? c,
};

/** Nombre de una respuesta: la opción, o el polo con su escala («Seria, escala Seria–Divertida»). */
function nombreSenal(s: SenalCalibrable, t: ReturnType<typeof useT>): string {
  const d = preguntaPorId.get(s.pregunta)?.deslizadores?.find((x) => x.izquierda.id === s.opcion.id || x.derecha.id === s.opcion.id);
  return d ? `${s.opcion.etiqueta} (${t('calibracion.escala', { izquierda: d.izquierda.etiqueta, derecha: d.derecha.etiqueta })})` : s.opcion.etiqueta;
}

function Efectos() {
  const t = useT();
  const calibracion = useApp((s) => s.calibracion);
  const [pregunta, setPregunta] = useState(CALIBRACION_PREGUNTAS[0]);
  const senales = SENALES.filter((s) => s.pregunta === pregunta);
  const [senalId, setSenalId] = useState(senales[0]?.id ?? '');
  const senal = senales.find((s) => s.id === senalId) ?? senales[0];
  const idP = useId(), idR = useId();
  const calibradosDe = (s: SenalCalibrable) => s.campos.filter((c) => c.clave in calibracion.valores).length;
  const campos = senal ? [...new Set(senal.campos.map((c) => (c.destino.tipo === 'efecto' ? c.destino.campo : 'personalidad')))] as CampoEfecto[] : [];
  const select = 'mt-1 min-h-11 w-full rounded-lg border border-borde-fuerte bg-superficie px-3';

  return (
    <div className="mt-3 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={idP} className="font-semibold">{t('calibracion.pregunta')}</label>
          <select id={idP} className={select} value={pregunta} onChange={(e) => { setPregunta(e.target.value); setSenalId(SENALES.find((s) => s.pregunta === e.target.value)?.id ?? ''); }}>
            {CALIBRACION_PREGUNTAS.map((id) => {
              const n = SENALES.filter((s) => s.pregunta === id).reduce((a, s) => a + calibradosDe(s), 0);
              return <option key={id} value={id}>{`${id} · ${preguntaPorId.get(id)?.titulo ?? ''}${n ? ` (${t('calibracion.grupoCalibrados', { n })})` : ''}`}</option>;
            })}
          </select>
        </div>
        <div>
          <label htmlFor={idR} className="font-semibold">{t('calibracion.respuesta')}</label>
          <select id={idR} className={select} value={senal?.id ?? ''} onChange={(e) => setSenalId(e.target.value)}>
            {senales.map((s) => {
              const n = calibradosDe(s);
              return <option key={s.id} value={s.id}>{nombreSenal(s, t) + (n ? ` (${t('calibracion.grupoCalibrados', { n })})` : '')}</option>;
            })}
          </select>
        </div>
      </div>
      {senal && campos.map((campo) => (
        <fieldset key={campo} className="rounded-lg border border-borde-suave p-3">
          <legend className="px-1 font-semibold">{t(`calibracion.campos.${campo}`)}</legend>
          <NotaCampo senal={senal} campo={campo} />
          <div className="mt-2 grid grid-cols-2 gap-3 xl:grid-cols-3">
            {senal.campos.filter((c) => c.destino.tipo === 'efecto' && c.destino.campo === campo).map((p) => {
              const nombre = NOMBRES_CAMPO[campo](p.destino.tipo === 'efecto' ? p.destino.clave : '', t);
              return <CampoValor key={p.clave} p={p} nombre={nombre} nombreLargo={`${nombreSenal(senal, t)}, ${t(`calibracion.campos.${campo}`)}: ${nombre}`} compacto />;
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** Origen y rango, iguales para todos los valores de un campo: se dicen una vez y no en cada casilla. */
function NotaCampo({ senal, campo }: { senal: SenalCalibrable; campo: CampoEfecto }) {
  const t = useT();
  const p = senal.campos.find((c) => c.destino.tipo === 'efecto' && c.destino.campo === campo);
  if (!p) return null;
  const f = (n: number) => formatoValor(n, p.paso);
  return <p className="text-texto-suave">{t(senal.origen === 'brief' ? 'calibracion.origenCampoBrief' : 'calibracion.origenCampoApp', { min: f(p.min), max: f(p.max) })}</p>;
}

/** Un valor calibrable: se escribe con coma o punto; fuera de rango no se aplica y lo dice con ícono y texto. */
function CampoValor({ p, nombre, ayuda, nombreLargo, compacto = false }: { p: Parametro; nombre: string; ayuda?: string; nombreLargo?: string; compacto?: boolean }) {
  const t = useT();
  const valor = useApp((s) => valorActual(s.calibracion, p.clave));
  const calibrado = useApp((s) => p.clave in s.calibracion.valores);
  const calibrar = useApp((s) => s.calibrar);
  const [texto, setTexto] = useState(() => formatoValor(valor, p.paso));
  const [error, setError] = useState('');
  const id = idCampo(p.clave);
  const f = (n: number) => formatoValor(n, p.paso);

  // Si el valor cambia por fuera (volver, importar), el campo lo muestra.
  useEffect(() => {
    if (leerNumero(texto) !== valor) { setTexto(f(valor)); setError(''); }
  }, [valor]);

  function escribir(v: string) {
    setTexto(v);
    const n = leerNumero(v);
    if (n === null) { setError(t('calibracion.noNumero', { ejemplo: f(p.inicial) })); return; }
    if (n < p.min || n > p.max) { setError(t('calibracion.fueraDeRango', { min: f(p.min), max: f(p.max) })); return; }
    setError('');
    calibrar(p.clave, n);
  }

  const origen = t(p.origen === 'brief' ? 'calibracion.origenBrief' : 'calibracion.origenApp');
  const describe = [ayuda && `${id}-ayuda`, `${id}-inicial`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={compacto ? 'space-y-1' : 'grid gap-x-4 gap-y-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto]'}>
      <div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <label htmlFor={id} className="font-semibold">{nombre}</label>
          {calibrado && <Insignia>{t('calibracion.calibrado')}</Insignia>}
        </div>
        {ayuda && <p id={`${id}-ayuda`} className="text-texto-suave">{ayuda}</p>}
        <p id={`${id}-inicial`} className="text-texto-suave">
          {compacto
            ? t('calibracion.inicialCorto', { valor: f(p.inicial) })
            : <>{t('calibracion.inicial', { valor: f(p.inicial) })} ({origen}). {t('calibracion.rango', { min: f(p.min), max: f(p.max) })}.</>}
        </p>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <input id={id} inputMode="decimal" autoComplete="off" spellCheck={false} value={texto} onChange={(e) => escribir(e.target.value)}
          aria-invalid={error ? true : undefined} aria-describedby={describe} data-clave={p.clave}
          className={`min-h-11 w-28 rounded-lg border bg-superficie px-3 tabular-nums ${error ? 'border-error' : 'border-borde-fuerte'}`} />
        {calibrado && (
          <Boton variante="fantasma" onClick={() => calibrar(p.clave, null)} aria-label={t('calibracion.volverANombre', { nombre: nombreLargo ?? nombre, valor: f(p.inicial) })}>
            {t('calibracion.volverA', { valor: f(p.inicial) })}
          </Boton>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-2 text-error sm:col-span-2" role="alert">
          <IconoError className="mt-0.5 shrink-0" />{error}
        </p>
      )}
    </div>
  );
}

// ───────── Vista previa ─────────

function VistaPrevia() {
  const t = useT();
  const proyectos = useApp((s) => s.proyectos);
  const cal = useCalibrado();
  const lista = useMemo(() => Object.values(proyectos).filter((p) => !p.archivado && !p.invitacion)
    .sort((a, b) => b.actualizado.localeCompare(a.actualizado)), [proyectos]);
  const [elegido, setElegido] = useState('');
  const proyecto: ProyectoGuardado | undefined = proyectos[elegido] && !proyectos[elegido].archivado ? proyectos[elegido] : lista[0];
  const comparacion = useMemo(() => (proyecto ? compararConInicial(proyecto, cal) : null), [proyecto, cal]);
  const idSel = useId();

  return (
    <Tarjeta as="section" className="space-y-4">
      <Subtitulo id="titulo-vista-previa">{t('calibracion.vistaPrevia')}</Subtitulo>
      {!proyecto || !comparacion ? <p>{t('calibracion.sinProyectos')}</p> : (
        <>
          <p className="text-texto-suave">{t('calibracion.vistaPreviaDesc')}</p>
          <div>
            <label htmlFor={idSel} className="font-semibold">{t('calibracion.proyecto')}</label>
            <select id={idSel} className="mt-1 min-h-11 w-full rounded-lg border border-borde-fuerte bg-superficie px-3" value={proyecto.id} onChange={(e) => setElegido(e.target.value)}>
              {lista.map((p) => <option key={p.id} value={p.id}>{(p.nombre || t('inicio.sinNombre')) + (p.etiqueta ? ` · ${p.etiqueta}` : '')}</option>)}
            </select>
          </div>
          <p className="font-semibold" aria-live="polite">
            {comparacion.total ? t('calibracion.resumen', { n: comparacion.total, total: ASPECTOS.length }) : t('calibracion.resumenNada')}
          </p>
          <ul className="space-y-3">
            {ASPECTOS.map((a) => (
              <li key={a} className="rounded-lg border border-borde-suave p-3" data-aspecto={a} data-cambio={comparacion.cambios[a] ? 'si' : 'no'}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{t(`calibracion.aspectos.${a}`)}</h3>
                  {comparacion.cambios[a]
                    ? <span className="inline-flex items-center gap-1 rounded-full border border-aviso bg-aviso-suave px-2 font-medium"><IconoInfo className="text-aviso" width="1em" height="1em" />{t('calibracion.cambio')}</span>
                    : <span className="text-texto-suave">{t('calibracion.igual')}</span>}
                </div>
                {comparacion.cambios[a] ? (
                  <dl className="mt-2 space-y-2">
                    <div><dt className="text-texto-suave">{t('calibracion.antes')}</dt><dd><Valor aspecto={a} r={comparacion.antes} /></dd></div>
                    <div><dt className="text-texto-suave">{t('calibracion.despues')}</dt><dd><Valor aspecto={a} r={comparacion.despues} /></dd></div>
                  </dl>
                ) : <div className="mt-2"><Valor aspecto={a} r={comparacion.despues} /></div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </Tarjeta>
  );
}

function Valor({ aspecto, r }: { aspecto: Aspecto; r: ResumenProyecto }) {
  const t = useT();
  const trato = useTrato();
  const mostrarPasion = useApp((s) => s.ajustes.mostrarPasion);
  const nombreArq = (a: Arquetipo | null) => (a ? arquetipoPorId.get(a)?.nombre ?? a : t('calibracion.sinDefinir'));
  switch (aspecto) {
    case 'arquetipos':
      return <p>{t('comparar.principal')}: {nombreArq(r.arquetipos.principal)} · {t('comparar.secundario')}: {nombreArq(r.arquetipos.secundario)}</p>;
    case 'dimensiones':
      return <p>{DIMENSIONES_DEF.filter((d) => d.id !== 'pasion' || mostrarPasion).map((d) => `${d.nombre} ${r.dimensiones[d.id]}`).join(' · ')}</p>;
    case 'punto':
      return (
        <p>
          {describirPunto(r.punto, trato)} ({t('calibracion.coordenadas', { x: formatoValor(r.punto.x), y: formatoValor(r.punto.y), croma: formatoValor(r.punto.croma) })})
          {r.manual && <span className="block text-texto-suave">{t('calibracion.puntoManual')}</span>}
        </p>
      );
    case 'recomendada':
      return <p>{t(`color.estrategia.nombre.${r.recomendada}`)}</p>;
    case 'colores':
      return <ul className="space-y-1">{Object.values(r.colores).map((hex, i) => <li key={i}><Muestra hex={hex} tamano="sm" /></li>)}</ul>;
    case 'tensiones':
      return <p>{r.tensiones.length ? r.tensiones.map((id) => t(`contradiccion.${id}.titulo`)).join(' · ') : t('calibracion.ninguna')}</p>;
  }
}
