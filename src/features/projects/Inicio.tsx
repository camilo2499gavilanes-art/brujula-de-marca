// Inicio: la biblioteca de proyectos. Buscar, filtrar, ordenar, duplicar, etiquetar, archivar, comparar y respaldar.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '../../app/contexto';
import { useApp } from '../../store/store';
import { leerArchivo, serializarRespaldo, MAX_ETIQUETA } from '../../store/importar';
import { espacioDelNavegador } from '../../store/almacenamiento';
import { calcularAvance } from '../../engine/recorrido';
import { NICHOS, nichoPorId, PREGUNTAS } from '../../data';
import { analizar, useCalibrado } from '../../store/useAnalisis';
import { descargarProyecto, descargarTexto } from '../export/descargar';
import { Aviso, Boton, BotonLink, Tarjeta, Titulo, Subtitulo } from '../../ui/componentes';
import { IconoAbajo, IconoArriba, IconoBasura, IconoCheck, IconoDescargar, IconoMas, IconoSubir } from '../../ui/Iconos';
import { NichoIcono } from './NichoIcono';
import {
  estadoDe, filtrarBiblioteca, FILTRO_INICIAL, formatoBytes, numeroDeCopia, paletasParecidas, tamanoProyecto,
  type EstadoProyecto, type FiltroBiblioteca, type OrdenBiblioteca,
} from './biblioteca';
import type { ProyectoGuardado } from '../../types';

const MAX_COMPARAR = 3;
const CAMPO = 'mt-1 min-h-11 w-full rounded-lg border border-borde-fuerte bg-superficie px-3';

const fecha = (iso: string, conHora = true) => {
  try { return new Intl.DateTimeFormat('es-CO', conHora ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'long' }).format(new Date(iso)); } catch { return iso; }
};
const hoy = () => new Date().toISOString().slice(0, 10);

type Mensaje = { tipo: 'exito' | 'error' | 'info'; textos: string[] };

export function Inicio() {
  const t = useT();
  const navegar = useNavigate();
  const proyectos = useApp((s) => s.proyectos);
  const ajustes = useApp((s) => s.ajustes);
  const importar = useApp((s) => s.importarProyecto);
  const restaurar = useApp((s) => s.restaurarRespaldo);
  const calibracion = useApp((s) => s.calibracion);
  const cal = useCalibrado();
  const marcarRespaldo = useApp((s) => s.marcarRespaldo);
  const archivo = useRef<HTMLInputElement>(null);
  const aviso = useRef<HTMLDivElement>(null);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [filtro, setFiltro] = useState<FiltroBiblioteca>(FILTRO_INICIAL);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [espacio, setEspacio] = useState<{ usado: number; cuota: number } | null>(null);

  // Los proyectos que este navegador abrió como cliente (desde un enlace) no son de la biblioteca.
  const todos = useMemo(() => Object.values(proyectos).filter((p) => !p.invitacion), [proyectos]);
  const nombreNicho = (id: string) => nichoPorId.get(id)?.nombre ?? id;
  const lista = filtrarBiblioteca(todos, filtro, nombreNicho);
  const enVista = todos.filter((p) => Boolean(p.archivado) === filtro.archivados);
  const archivados = todos.filter((p) => p.archivado).length;
  const nichosEnVista = NICHOS.filter((n) => enVista.some((p) => p.nicho === n.id));
  const hayFiltros = filtro.texto !== '' || filtro.nicho !== '' || filtro.estado !== '';
  const elegidos = seleccion.filter((id) => proyectos[id] && !proyectos[id].archivado);
  const totalBytes = todos.reduce((suma, p) => suma + tamanoProyecto(p), 0);

  // El color principal de cada marca sale del mismo análisis que el kit; se recalcula solo si cambian los proyectos.
  const parecidos = useMemo(() => paletasParecidas(todos, (p) => analizar(p, cal).color.activa.colores.principal, cal.v['color.parecido']), [todos, cal]);

  useEffect(() => { espacioDelNavegador().then(setEspacio); }, [proyectos]);

  const nombreDe = (p: Pick<ProyectoGuardado, 'nombre'>) => p.nombre || t('inicio.sinNombre');
  function avisar(m: Mensaje, enfocar = false) {
    setMensaje(m);
    if (enfocar) requestAnimationFrame(() => aviso.current?.focus());
  }

  async function alImportar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = leerArchivo(await f.text());
    if (!r.ok) { avisar({ tipo: 'error', textos: [t(`importar.${r.error}`, { version: r.version ?? '' })] }, true); return; }
    if (r.tipo === 'respuestasCliente') { navegar(`/respuestas/${r.datos}`); return; }
    // Una calibración cambia los resultados de toda la biblioteca: se revisa y confirma en su pantalla.
    if (r.tipo === 'calibracion') { navegar('/calibracion', { state: { importada: { valores: r.calibracion.valores, descartados: r.descartados } } }); return; }
    if (r.tipo === 'proyecto') {
      const id = importar(r.proyecto, t('importar.etiquetaCopia'));
      setMensaje({ tipo: 'exito', textos: [t('inicio.importadoOk', { nombre: nombreDe(r.proyecto) })] });
      navegar(`/p/${id}/diagnostico`);
      return;
    }
    const resumen = restaurar(r.proyectos, r.ajustes, r.calibracion);
    const textos = r.proyectos.length === 0 ? [t('biblioteca.restauradoVacio')] : [t('biblioteca.restaurado', { agregados: resumen.agregados, actualizados: resumen.actualizados, sinCambios: resumen.sinCambios })];
    if (r.descartados) textos.push(t('biblioteca.restauradoDescartados', { n: r.descartados }));
    if (resumen.ajustesRestaurados) textos.push(t('biblioteca.restauradoAjustes'));
    if (resumen.calibracionRestaurada !== undefined) textos.push(t(resumen.calibracionRestaurada ? 'biblioteca.restauradaCalibracion' : 'biblioteca.calibracionConservada'));
    setFiltro(FILTRO_INICIAL);
    avisar({ tipo: r.descartados ? 'info' : 'exito', textos }, true);
  }

  function descargarRespaldo() {
    descargarTexto(serializarRespaldo(todos, ajustes, new Date(), calibracion), `brujula-de-marca-respaldo-${hoy()}.json`, 'application/json');
    marcarRespaldo();
  }

  function alternarComparar(id: string) {
    if (elegidos.includes(id)) { setSeleccion(elegidos.filter((x) => x !== id)); return; }
    if (elegidos.length >= MAX_COMPARAR) { avisar({ tipo: 'info', textos: [t('biblioteca.seleccionLlena')] }); return; }
    setSeleccion([...elegidos, id]);
  }

  const cambiarFiltro = (f: Partial<FiltroBiblioteca>) => setFiltro((x) => ({ ...x, ...f }));

  return (
    <div className="space-y-10">
      <section className="max-w-3xl">
        <Titulo>{t('app.nombre')}</Titulo>
        <p className="mt-3 text-lg">{t('inicio.bienvenida')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <BotonLink to="/nuevo" variante="primario"><IconoMas /> {t('inicio.nuevaMarca')}</BotonLink>
          <Boton onClick={() => archivo.current?.click()}><IconoSubir /> {t('inicio.importar')}</Boton>
          <input ref={archivo} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={alImportar} />
        </div>
      </section>

      <section aria-labelledby="titulo-proyectos" className="space-y-4">
        <div>
          <Subtitulo id="titulo-proyectos">{filtro.archivados ? t('biblioteca.tituloArchivados') : t('inicio.proyectos')}</Subtitulo>
          <p className="mt-1 text-texto-suave">{filtro.archivados ? t('biblioteca.archivadosNota') : t('inicio.datosLocales')}</p>
        </div>

        <div ref={aviso} tabIndex={-1} className="outline-none" role="status">
          {mensaje && (
            <Aviso tipo={mensaje.tipo}>
              {mensaje.textos.map((x) => <p key={x}>{x}</p>)}
            </Aviso>
          )}
        </div>

        {!filtro.archivados && parecidos.length > 0 && (
          <Aviso tipo="aviso">
            <p className="font-semibold">{t('biblioteca.parecidosTitulo')}</p>
            <ul className="mt-2 space-y-3">
              {parecidos.map((x) => {
                const a = proyectos[x.a], b = proyectos[x.b];
                return (
                  <li key={`${x.a}-${x.b}`}>
                    <p>{t('biblioteca.parecido', { a: nombreDe(a), b: nombreDe(b), sector: nichoPorId.get(a.nicho)?.nombreCorto ?? a.nicho, hexA: x.hexA, hexB: x.hexB })}</p>
                    <p className="mt-1">{t('biblioteca.parecidoAyuda')}</p>
                    <BotonLink to={`/comparar?ids=${x.a},${x.b}`} className="mt-2">{t('biblioteca.compararPar', { a: nombreDe(a), b: nombreDe(b) })}</BotonLink>
                  </li>
                );
              })}
            </ul>
          </Aviso>
        )}

        {todos.length > 0 && (
          <form role="search" aria-label={t('biblioteca.filtros')} onSubmit={(e) => e.preventDefault()} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="font-medium">{t('biblioteca.buscar')}</span>
              <input type="search" value={filtro.texto} onChange={(e) => cambiarFiltro({ texto: e.target.value })} className={CAMPO} aria-describedby="buscar-ayuda" />
              <span id="buscar-ayuda" className="mt-1 block text-texto-suave">{t('biblioteca.buscarAyuda')}</span>
            </label>
            <label className="block">
              <span className="font-medium">{t('biblioteca.sector')}</span>
              <select value={filtro.nicho} onChange={(e) => cambiarFiltro({ nicho: e.target.value })} className={CAMPO}>
                <option value="">{t('biblioteca.todosSectores')}</option>
                {nichosEnVista.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium">{t('biblioteca.estado')}</span>
              <select value={filtro.estado} onChange={(e) => cambiarFiltro({ estado: e.target.value as '' | EstadoProyecto })} className={CAMPO}>
                <option value="">{t('biblioteca.todosEstados')}</option>
                {(['en_curso', 'completo'] as const).map((v) => <option key={v} value={v}>{t(`biblioteca.estadoValor.${v}`)}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="font-medium">{t('biblioteca.orden')}</span>
              <select value={filtro.orden} onChange={(e) => cambiarFiltro({ orden: e.target.value as OrdenBiblioteca })} className={CAMPO}>
                {(['recientes', 'creados', 'nombre'] as const).map((v) => <option key={v} value={v}>{t(`biblioteca.ordenValor.${v}`)}</option>)}
              </select>
            </label>
          </form>
        )}

        {todos.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p aria-live="polite">{t('biblioteca.mostrando', { n: lista.length, total: enVista.length })}</p>
            {hayFiltros && <Boton variante="fantasma" onClick={() => setFiltro((f) => ({ ...FILTRO_INICIAL, archivados: f.archivados, orden: f.orden }))}>{t('biblioteca.limpiarFiltros')}</Boton>}
            {(archivados > 0 || filtro.archivados) && (
              <Boton variante="fantasma" onClick={() => setFiltro((f) => ({ ...FILTRO_INICIAL, orden: f.orden, archivados: !f.archivados }))}>
                {filtro.archivados ? t('biblioteca.verActivos') : t('biblioteca.verArchivados', { n: archivados })}
              </Boton>
            )}
          </div>
        )}

        {elegidos.length > 0 && !filtro.archivados && (
          <Tarjeta className="flex flex-wrap items-center gap-3 border-acento">
            <p className="w-full min-w-0 sm:w-auto sm:flex-1">
              {t('biblioteca.seleccion', { n: elegidos.length, nombres: elegidos.map((id) => `«${nombreDe(proyectos[id])}${proyectos[id].etiqueta ? ` · ${proyectos[id].etiqueta}` : ''}»`).join(', ') })}
              {elegidos.length < 2 && <span className="block text-texto-suave">{t('biblioteca.seleccionUna')}</span>}
            </p>
            {elegidos.length >= 2 && <BotonLink to={`/comparar?ids=${elegidos.join(',')}`} variante="primario">{t('biblioteca.verComparacion')}</BotonLink>}
            <Boton onClick={() => setSeleccion([])}>{t('biblioteca.quitarSeleccion')}</Boton>
          </Tarjeta>
        )}

        {todos.length === 0 ? (
          <p>{t('inicio.sinProyectos')}</p>
        ) : lista.length === 0 ? (
          <p>{filtro.archivados && !hayFiltros ? t('biblioteca.sinArchivados') : t('biblioteca.sinResultados')}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lista.map((p) => (
              <TarjetaProyecto key={p.id} p={p} todos={todos} elegido={elegidos.includes(p.id)}
                alComparar={() => alternarComparar(p.id)} avisar={avisar} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-respaldo" className="max-w-3xl space-y-3">
        <Subtitulo id="titulo-respaldo">{t('biblioteca.respaldo')}</Subtitulo>
        <p>{t('biblioteca.respaldoIntro')}</p>
        <p className="text-texto-suave">{ajustes.ultimoRespaldo ? t('biblioteca.ultimoRespaldo', { fecha: fecha(ajustes.ultimoRespaldo) }) : t('biblioteca.sinRespaldo')}</p>
        <div className="flex flex-wrap gap-3">
          <Boton variante="primario" onClick={descargarRespaldo} disabled={todos.length === 0}><IconoDescargar /> {t('biblioteca.descargarRespaldo')}</Boton>
        </div>
        {todos.length > 0 && <p className="text-texto-suave">{t('biblioteca.espacioProyectos', { tamano: formatoBytes(totalBytes) })}</p>}
        {espacio && espacio.cuota > 0 && (
          <p className="text-texto-suave">{t('biblioteca.espacioNavegador', { usado: formatoBytes(espacio.usado), cuota: formatoBytes(espacio.cuota) })}</p>
        )}
      </section>
    </div>
  );
}

type Panel = 'menu' | 'etiqueta' | 'eliminar' | null;

function TarjetaProyecto({ p, todos, elegido, alComparar, avisar }: {
  p: ProyectoGuardado; todos: ProyectoGuardado[]; elegido: boolean; alComparar: () => void;
  avisar: (m: Mensaje, enfocar?: boolean) => void;
}) {
  const t = useT();
  const duplicar = useApp((s) => s.duplicarProyecto);
  const etiquetar = useApp((s) => s.etiquetarProyecto);
  const archivar = useApp((s) => s.archivarProyecto);
  const eliminar = useApp((s) => s.eliminarProyecto);
  // Paneles dentro de la tarjeta (no window.confirm ni menús flotantes: algunos marcos los bloquean y en el celular se pierden).
  const [panel, setPanel] = useState<Panel>(null);
  const [etiqueta, setEtiqueta] = useState(p.etiqueta ?? '');
  const avance = calcularAvance(p, PREGUNTAS);
  const estado = estadoDe(p);
  const nicho = nichoPorId.get(p.nicho);
  const nombre = p.nombre || t('inicio.sinNombre');
  const idPanel = `acciones-${p.id}`;

  function alDuplicar() {
    const n = numeroDeCopia(todos, p.nombre);
    const etiquetaCopia = n <= 1 ? t('biblioteca.etiquetaCopia') : t('biblioteca.etiquetaCopiaN', { n });
    duplicar(p.id, etiquetaCopia);
    setPanel(null);
    avisar({ tipo: 'exito', textos: [t('biblioteca.duplicadoOk', { nombre, etiqueta: etiquetaCopia })] }, true);
  }
  function alArchivar() {
    archivar(p.id, !p.archivado);
    avisar({ tipo: 'exito', textos: [t(p.archivado ? 'biblioteca.desarchivadoOk' : 'biblioteca.archivadoOk', { nombre })] }, true);
  }

  return (
    <Tarjeta as="li" className={`flex flex-col gap-3 ${elegido ? 'outline outline-2 outline-acento' : ''}`}>
      <div className="flex items-start gap-3">
        <NichoIcono nicho={p.nicho} className="shrink-0 text-acento" />
        <div className="min-w-0">
          <h3 className="text-lg font-semibold leading-snug">{nombre}</h3>
          {p.etiqueta && <p className="mt-1 inline-block rounded-md bg-superficie-2 px-2 font-medium">{t('biblioteca.etiquetaDe', { etiqueta: p.etiqueta })}</p>}
          <p className="text-texto-suave">{nicho?.nombreCorto ?? t('inicio.sinNicho')} · {t(`modo.${p.duracion}`)}</p>
        </div>
      </div>
      <p className="flex items-center gap-2">
        {estado === 'completo' && <IconoCheck className="shrink-0 text-exito" />}
        <span>{t(`biblioteca.estadoValor.${estado}`)} · {t('inicio.avance', { respondidas: avance.respondidas, total: avance.total })}</span>
      </p>
      <p className="text-texto-suave">{t('biblioteca.meta', { fecha: fecha(p.actualizado), tamano: formatoBytes(tamanoProyecto(p)) })}</p>

      <div className="mt-auto flex flex-wrap gap-2">
        <BotonLink to={`/p/${p.id}/preguntas`} variante="primario" aria-label={t('inicio.abrirNombre', { nombre })}>{t('inicio.abrir')}</BotonLink>
        {!p.archivado && (
          <Boton aria-pressed={elegido} aria-label={t('biblioteca.compararNombre', { nombre })} onClick={alComparar}>
            {elegido && <IconoCheck />} {t('biblioteca.comparar')}
          </Boton>
        )}
        <Boton aria-expanded={panel === 'menu'} aria-controls={idPanel} aria-label={t('biblioteca.masAccionesNombre', { nombre })}
          onClick={() => setPanel(panel === 'menu' ? null : 'menu')}>
          {t('biblioteca.masAcciones')} {panel === 'menu' ? <IconoArriba /> : <IconoAbajo />}
        </Boton>
      </div>

      <div id={idPanel}>
        {panel === 'menu' && (
          <div className="flex flex-wrap gap-2 border-t border-borde-suave pt-3">
            {!p.archivado && <Boton onClick={alDuplicar}>{t('biblioteca.duplicar')}</Boton>}
            <Boton onClick={() => { setEtiqueta(p.etiqueta ?? ''); setPanel('etiqueta'); }}>{t('biblioteca.cambiarEtiqueta')}</Boton>
            <Boton onClick={() => descargarProyecto(p)}><IconoDescargar /> {t('inicio.exportar')}</Boton>
            <Boton onClick={alArchivar}>{p.archivado ? t('biblioteca.desarchivar') : t('biblioteca.archivar')}</Boton>
            <Boton variante="peligro" aria-label={t('inicio.eliminarNombre', { nombre })} onClick={() => setPanel('eliminar')}><IconoBasura /> {t('inicio.eliminar')}</Boton>
          </div>
        )}
        {panel === 'etiqueta' && (
          <form className="border-t border-borde-suave pt-3" onSubmit={(e) => {
            e.preventDefault();
            etiquetar(p.id, etiqueta);
            setPanel(null);
            avisar({ tipo: 'exito', textos: [t('biblioteca.etiquetaOk')] });
          }}>
            <label className="block">
              <span className="font-medium">{t('biblioteca.etiqueta')}</span>
              <input autoFocus value={etiqueta} maxLength={MAX_ETIQUETA} onChange={(e) => setEtiqueta(e.target.value)} className={CAMPO} aria-describedby={`etiqueta-ayuda-${p.id}`} />
            </label>
            <p id={`etiqueta-ayuda-${p.id}`} className="mt-1 text-texto-suave">{t('biblioteca.etiquetaAyuda')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Boton type="submit" variante="primario">{t('biblioteca.guardar')}</Boton>
              <Boton onClick={() => setPanel('menu')}>{t('inicio.cancelar')}</Boton>
            </div>
          </form>
        )}
        {panel === 'eliminar' && (
          <Aviso tipo="aviso" rol="alert">
            <p>{t('inicio.confirmarEliminar', { nombre })}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Boton variante="peligro" onClick={() => { eliminar(p.id); avisar({ tipo: 'exito', textos: [t('biblioteca.eliminadoOk', { nombre })] }, true); }}>{t('inicio.confirmarSi')}</Boton>
              <Boton autoFocus onClick={() => setPanel('menu')}>{t('inicio.cancelar')}</Boton>
            </div>
          </Aviso>
        )}
      </div>
    </Tarjeta>
  );
}
