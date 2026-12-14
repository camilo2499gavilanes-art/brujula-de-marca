// Pantalla 8 del brief: las seis piezas del kit. Brand board (PNG y PDF), manual en PDF, tokens de diseño,
// brief de logo (texto y PDF), prompts editables y el proyecto en JSON. Todo se genera en el navegador.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { paletaPorId } from '../../data';
import { idsSupuestos } from '../../engine/defaults';
import { generarTokens, promptsLogo } from '../../engine/kit';
import { useApp } from '../../store/store';
import { Aviso, Boton, BotonLink, Subtitulo, Tarjeta, Titulo } from '../../ui/componentes';
import { IconoDescargar } from '../../ui/Iconos';
import type { ArchivoTokens, ClaveTexto, TextoMarca } from '../../types';
import { Aplicacion, legalDe, type Pieza } from '../color-lab/Aplicaciones';
import { datosPieza } from '../color-lab/LaboratorioColor';
import { useDatosBoard, VistaBoard } from '../kit/BrandBoard';
import { TextoEditable } from '../typography/TextoEditable';
import { useFuentesPar } from '../typography/cargarFuentes';
import { archivoDe, descargarBlob, descargarProyecto, descargarTexto, descargarUrl } from './descargar';
import { datosBrief, datosManual, fechaLarga, type PiezaManual } from './manual';
import { ORIGEN_NAVEGADOR, precargarWoff } from './pdf/fuentesNavegador';

type Estado = { fase: 'quieto' | 'generando' | 'listo' | 'error'; respaldo?: boolean };
const ANCHO_BOCETO = 560;

/** Una acción de descarga con su estado anunciado (generando, listo, error). */
function useAccion() {
  const [estado, setEstado] = useState<Estado>({ fase: 'quieto' });
  const correr = async (tarea: () => Promise<{ respaldo?: boolean } | void>) => {
    setEstado({ fase: 'generando' });
    try {
      const r = await tarea();
      setEstado({ fase: 'listo', respaldo: !!r?.respaldo });
    } catch (e) {
      console.error(e);
      setEstado({ fase: 'error' });
    }
  };
  return { estado, correr, ocupado: estado.fase === 'generando' };
}

function EstadoAccion({ estado }: { estado: Estado }) {
  const t = useT();
  return (
    <>
      <p role="status" className="min-h-6">{estado.fase === 'generando' ? t('exportar.generando') : estado.fase === 'listo' ? t('exportar.listo') : ''}</p>
      {estado.fase === 'listo' && estado.respaldo && <div className="mt-2"><Aviso tipo="aviso">{t('exportar.respaldo')}</Aviso></div>}
      {estado.fase === 'error' && <div className="mt-2"><Aviso tipo="error" rol="alert">{t('exportar.error')}</Aviso></div>}
    </>
  );
}

/** Botón que copia un texto y lo anuncia. */
function Copiar({ texto, nombre }: { texto: string; nombre: string }) {
  const t = useT();
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { if (!copiado) return; const id = setTimeout(() => setCopiado(false), 2500); return () => clearTimeout(id); }, [copiado]);
  return (
    <>
      <Boton onClick={() => navigator.clipboard?.writeText(texto).then(() => setCopiado(true), () => setCopiado(false))}>
        {t('verbal.copiar')}<span className="sr-only"> «{nombre}»</span>
      </Boton>
      <span role="status" className="inline-flex min-h-11 items-center text-exito">{copiado ? t('verbal.copiado') : ''}</span>
    </>
  );
}

function Seccion({ id, titulo, desc, children }: { id: string; titulo: string; desc?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <Subtitulo id={id}>{titulo}</Subtitulo>
      {desc && <p className="mt-1 max-w-3xl text-texto-suave">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Exportar() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const ajustes = useApp((s) => s.ajustes);
  const datosBoard = useDatosBoard();
  const par = analisis.tipografia.activo;
  const estadoFuentes = useFuentesPar(par);
  useEffect(() => { precargarWoff(par); }, [par]);

  const board = useRef<HTMLDivElement>(null);
  const bocetos = useRef<Partial<Record<Pieza, HTMLDivElement | null>>>({});
  const accionPng = useAccion(), accionBoardPdf = useAccion(), accionManual = useAccion(), accionBrief = useAccion();

  const p = analisis.color.activa;
  const marca = proyecto.nombre || t('kit.sinNombre');
  const familia = paletaPorId.get(p.familiaId)?.nombre ?? '';
  const pendientes = Object.values(analisis.efectivas).filter((r) => r.noSeAun).length + idsSupuestos(analisis.efectivas).length;
  const legal = legalDe(proyecto.nicho);
  const piezasManual: Pieza[] = ['post', 'tarjeta', 'web', legal === 'alimentos' || legal === 'cosmeticos' ? 'etiqueta' : 'fachada'];
  const propuestaNombre = t(`color.estrategia.nombre.${p.estrategia}`);
  const brief = analisis.kit.brief;
  const tokens = generarTokens(analisis.kit.contexto, new Date().toISOString().slice(0, 10));
  const generados = promptsLogo(analisis.kit.contexto, brief);
  const prompts: (TextoMarca & { nombre: string; idioma: string })[] = generados.map((x) => {
    const clave = `prompt_${x.herramienta}_${x.idioma}` as ClaveTexto;
    const editado = proyecto.textosEditados?.[clave];
    return {
      clave, texto: editado ?? x.texto, sugerido: x.texto, editado: editado !== undefined, razones: [], faltan: [],
      nombre: `${x.nombre} · ${t(`kit.prompts.idioma.${x.idioma}`)}`, idioma: x.idioma,
    };
  });

  const descargarPng = () => accionPng.correr(async () => {
    const { pngDelBoard } = await import('./png');
    descargarUrl(await pngDelBoard(board.current!), archivoDe(proyecto, 'board', 'png'));
  });
  const descargarBoardPdf = () => accionBoardPdf.correr(async () => {
    const [{ pngDelBoard }, { pdfBoard }] = await Promise.all([import('./png'), import('./pdf/generar')]);
    const imagen = await pngDelBoard(board.current!);
    descargarBlob(await pdfBoard(imagen, t('exportar.board.tituloPdf', { marca }), ajustes.consultor.trim() || 'Brújula de Marca'), archivoDe(proyecto, 'board', 'pdf'));
  });
  const descargarManual = () => accionManual.correr(async () => {
    const [{ pngDeNodo }, { pdfManual, prepararFuentes }] = await Promise.all([import('./png'), import('./pdf/generar')]);
    const { fuentes, respaldo } = await prepararFuentes(par, ORIGEN_NAVEGADOR);
    const piezas: PiezaManual[] = [];
    for (const pieza of piezasManual) {
      const nombre = t(`color.mockup.nombre.${pieza}`);
      const nodo = bocetos.current[pieza];
      try { piezas.push(nodo ? { nombre, ...(await pngDeNodo(nodo)) } : { nombre }); } catch { piezas.push({ nombre }); }
    }
    const datos = datosManual({ proyecto, analisis, consultor: ajustes.consultor, logo: ajustes.logoConsultor, mostrarPasion: ajustes.mostrarPasion, fecha: fechaLarga(), piezas });
    descargarBlob(await pdfManual(datos, fuentes), archivoDe(proyecto, 'manual', 'pdf'));
    return { respaldo };
  });
  const descargarBriefPdf = () => accionBrief.correr(async () => {
    const { pdfBrief, prepararFuentes } = await import('./pdf/generar');
    const { fuentes, respaldo } = await prepararFuentes(par, ORIGEN_NAVEGADOR);
    const datos = datosBrief({ proyecto, analisis, consultor: ajustes.consultor, logo: ajustes.logoConsultor, fecha: fechaLarga() });
    descargarBlob(await pdfBrief(datos, fuentes), archivoDe(proyecto, 'brief-logo', 'pdf'));
    return { respaldo };
  });

  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <Titulo>{t('exportar.titulo')}</Titulo>
        <p className="mt-3 text-lg">{t('exportar.intro')}</p>
        <div className="mt-4 space-y-3">
          <Aviso tipo="aviso">{t('exportar.canva', { titulos: par.titulos, texto: par.texto })}</Aviso>
          {pendientes > 0 && (
            <Aviso>{t('exportar.pendientes', { n: pendientes })} <Link to={`/p/${proyecto.id}/diagnostico`}>{t('kit.solidez.ir.diagnostico')}</Link></Aviso>
          )}
          <Aviso>
            {ajustes.consultor.trim()
              ? t(ajustes.logoConsultor ? 'exportar.pieConLogo' : 'exportar.pieSinLogo', { consultor: ajustes.consultor.trim() })
              : t('exportar.pieVacio')}{' '}
            <Link to="/ajustes">{t('exportar.irAjustes')}</Link>
          </Aviso>
        </div>
      </header>

      <Seccion id="t-board" titulo={t('kit.board.titulo')} desc={t('exportar.board.desc')}>
        <div className="max-w-5xl">
          <VistaBoard datos={datosBoard} boardRef={board}
            etiqueta={t('kit.board.alt', { marca: datosBoard.nombre, familia, titulos: par.titulos, texto: par.texto })} />
          {estadoFuentes === 'error' && <div className="mt-2"><Aviso tipo="aviso">{t('tipografia.error')}</Aviso></div>}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Boton variante="primario" onClick={descargarPng} disabled={accionPng.ocupado}><IconoDescargar /> {t('exportar.board.png')}</Boton>
          <Boton onClick={descargarBoardPdf} disabled={accionBoardPdf.ocupado}><IconoDescargar /> {t('exportar.board.pdf')}</Boton>
        </div>
        <EstadoAccion estado={accionPng.estado.fase !== 'quieto' && accionBoardPdf.estado.fase === 'quieto' ? accionPng.estado : accionBoardPdf.estado} />
      </Seccion>

      <Seccion id="t-manual" titulo={t('exportar.manual.titulo')} desc={t('exportar.manual.desc')}>
        <Boton variante="primario" onClick={descargarManual} disabled={accionManual.ocupado}><IconoDescargar /> {t('exportar.manual.boton')}</Boton>
        <EstadoAccion estado={accionManual.estado} />
      </Seccion>

      <Seccion id="t-brief" titulo={t('kit.logo.titulo')} desc={t('exportar.brief.desc')}>
        <Tarjeta className="max-w-4xl">
          <p lang="es" className="max-h-96 overflow-y-auto whitespace-pre-line" tabIndex={0} aria-label={t('exportar.brief.textoAria')}>{brief.texto}</p>
        </Tarjeta>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Boton variante="primario" onClick={descargarBriefPdf} disabled={accionBrief.ocupado}><IconoDescargar /> {t('exportar.brief.pdf')}</Boton>
          <Copiar texto={brief.texto} nombre={t('kit.logo.titulo')} />
        </div>
        <EstadoAccion estado={accionBrief.estado} />
      </Seccion>

      <Seccion id="t-prompts" titulo={t('kit.prompts.titulo')} desc={t('exportar.prompts.desc')}>
        <div className="max-w-4xl"><Aviso tipo="aviso">{t('kit.logo.aviso')}</Aviso></div>
        {(['es', 'en'] as const).map((idioma) => (
          <div key={idioma} className="mt-6">
            <h3 className="text-lg font-semibold">{t(`exportar.prompts.${idioma}`)}</h3>
            <ul className="mt-3 grid gap-4 lg:grid-cols-3" lang={idioma}>
              {prompts.filter((x) => x.idioma === idioma).map((x) => <TextoEditable key={x.clave} texto={x} nombre={x.nombre} />)}
            </ul>
          </div>
        ))}
      </Seccion>

      <Seccion id="t-tokens" titulo={t('exportar.tokens.titulo')} desc={t('exportar.tokens.desc')}>
        <ul className="grid max-w-5xl gap-4 md:grid-cols-2">
          {tokens.map((a) => <ArchivoToken key={a.id} archivo={a} />)}
        </ul>
      </Seccion>

      <Seccion id="t-json" titulo={t('exportar.jsonTitulo')} desc={t('exportar.jsonDesc')}>
        <Boton variante="primario" onClick={() => descargarProyecto(proyecto)}><IconoDescargar /> {t('exportar.jsonBoton')}</Boton>
      </Seccion>

      <nav aria-label={t('pasos.navegacion')} className="flex flex-wrap gap-3 border-t border-borde-suave pt-6">
        <BotonLink to={`/p/${proyecto.id}/kit`}>{t('exportar.volverKit')}</BotonLink>
      </nav>

      {/* Bocetos a tamaño fijo, fuera de la vista, para pasarlos a imagen en el manual. */}
      <div aria-hidden="true" inert style={{ position: 'fixed', left: -10000, top: 0, width: ANCHO_BOCETO, pointerEvents: 'none' }}>
        {piezasManual.map((pieza) => (
          <div key={pieza} ref={(n) => { bocetos.current[pieza] = n; }} style={{ width: ANCHO_BOCETO, background: '#FFFFFF' }}>
            <Aplicacion pieza={pieza} datos={datosPieza(p, 'normal', proyecto.nombre, proyecto.nicho, par)} propuesta={propuestaNombre} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ArchivoToken({ archivo: a }: { archivo: ArchivoTokens }) {
  const t = useT();
  const nombre = t(`exportar.tokens.${a.id}.nombre`);
  return (
    <Tarjeta as="li">
      <h3 className="text-lg font-semibold">{nombre}</h3>
      <p className="text-texto-suave">{t(`exportar.tokens.${a.id}.desc`)}</p>
      <p className="mt-1 break-all font-mono">{a.archivo}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Boton variante="primario" onClick={() => descargarTexto(a.contenido, a.archivo, a.tipo)}><IconoDescargar /> {t('exportar.tokens.descargar')}<span className="sr-only"> «{a.archivo}»</span></Boton>
        <Copiar texto={a.contenido} nombre={a.archivo} />
      </div>
      <details className="mt-2">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-acento underline underline-offset-2">{t('exportar.tokens.ver')}<span className="sr-only"> «{a.archivo}»</span></summary>
        <pre tabIndex={0} className="mt-2 max-h-72 overflow-auto rounded-lg bg-superficie-2 p-3 text-base leading-relaxed">{a.contenido}</pre>
      </details>
    </Tarjeta>
  );
}
