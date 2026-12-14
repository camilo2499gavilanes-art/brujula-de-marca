// Pantalla 7 del brief: brand board, plataforma completa, índice de solidez y próximos pasos según el nicho.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { paletaPorId, preguntaPorId } from '../../data';
import { idsSupuestos } from '../../engine/defaults';
import { esReal } from '../../engine/kit';
import { valorDe } from '../../engine/recorrido';
import { Aviso, Boton, BotonLink, Subtitulo, Titulo } from '../../ui/componentes';
import { IconoDescargar } from '../../ui/Iconos';
import type { ValorValores } from '../../types';
import { rutaAjuste } from '../diagnosis/Origen';
import { archivoDe } from '../export/descargar';
import { precargarWoff } from '../export/pdf/fuentesNavegador';
import { useFuentesPar } from '../typography/cargarFuentes';
import { useDatosBoard, VistaBoard } from './BrandBoard';
import { Indicadores, Pasos } from './Pasos';
import { Solidez } from './Solidez';

type EstadoPng = 'quieto' | 'generando' | 'listo' | 'error';

export function Kit() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const datos = useDatosBoard();
  const estadoFuentes = useFuentesPar(analisis.tipografia.activo);
  // Las letras en WOFF del PDF quedan en caché desde aquí, para exportar después aunque no haya conexión.
  useEffect(() => { precargarWoff(analisis.tipografia.activo); }, [analisis.tipografia.activo]);
  const board = useRef<HTMLDivElement>(null);
  const [png, setPng] = useState<EstadoPng>('quieto');
  const pendientes = Object.values(analisis.efectivas).filter((r) => r.noSeAun).length + idsSupuestos(analisis.efectivas).length;
  const familia = paletaPorId.get(analisis.color.activa.familiaId)?.nombre ?? '';

  async function descargar() {
    if (!board.current) return;
    setPng('generando');
    try {
      const { descargarPngBoard } = await import('../export/png');
      await descargarPngBoard(board.current, archivoDe(proyecto, 'board', 'png'));
      setPng('listo');
    } catch {
      setPng('error');
    }
  }

  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <Titulo>{t('kit.titulo')}</Titulo>
        <p className="mt-3 text-lg">{t('kit.intro')}</p>
        {pendientes > 0 && (
          <div className="mt-4">
            <Aviso tipo="aviso">{t('kit.pendientesAviso', { n: pendientes })} <Link to={`/p/${proyecto.id}/diagnostico`}>{t('kit.solidez.ir.diagnostico')}</Link></Aviso>
          </div>
        )}
      </header>

      <section aria-labelledby="t-board">
        <Subtitulo id="t-board">{t('kit.board.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('kit.board.desc')}</p>
        <figure className="mt-4 max-w-5xl">
          <VistaBoard datos={datos} boardRef={board}
            etiqueta={t('kit.board.alt', { marca: datos.nombre, familia, titulos: datos.par.titulos, texto: datos.par.texto })} />
          {estadoFuentes === 'error' && <div className="mt-2"><Aviso tipo="aviso">{t('tipografia.error')}</Aviso></div>}
        </figure>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Boton variante="primario" onClick={descargar} disabled={png === 'generando'}><IconoDescargar /> {t('kit.board.descargarPng')}</Boton>
          <BotonLink to={`/p/${proyecto.id}/exportar`}>{t('kit.irExportar')}</BotonLink>
          <p role="status" className="min-h-6">{png === 'generando' ? t('kit.board.generando') : png === 'listo' ? t('kit.board.listo') : ''}</p>
        </div>
        {png === 'error' && <div className="mt-2"><Aviso tipo="error" rol="alert">{t('kit.board.error')}</Aviso></div>}
      </section>

      <section aria-labelledby="t-plataforma">
        <Subtitulo id="t-plataforma">{t('kit.plataforma.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('kit.plataforma.desc')}</p>
        <div className="mt-4"><Plataforma /></div>
      </section>

      <section aria-labelledby="t-solidez">
        <Subtitulo id="t-solidez">{t('kit.solidez.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('kit.solidez.intro')}</p>
        <div className="mt-4"><Solidez /></div>
      </section>

      <section aria-labelledby="t-pasos">
        <Subtitulo id="t-pasos">{t('kit.pasos.titulo')}</Subtitulo>
        <div className="mt-4 max-w-3xl"><Pasos /></div>
      </section>

      <section aria-labelledby="t-indicadores">
        <Subtitulo id="t-indicadores">{t('kit.indicadores.titulo')}</Subtitulo>
        <div className="mt-3 max-w-3xl"><Indicadores /></div>
      </section>

      <nav className="flex flex-wrap gap-3 border-t border-borde-suave pt-6" aria-label={t('pasos.navegacion')}>
        <BotonLink to="../tipografia">{t('kit.anterior')}</BotonLink>
        <BotonLink to="../exportar" variante="primario">{t('kit.irExportar')}</BotonLink>
      </nav>
    </div>
  );
}

/** Plataforma de marca completa, en solo lectura: se edita en "Tipografía y voz". */
function Plataforma() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const voz = analisis.voz;
  const ef = analisis.efectivas;
  const texto = (clave: string) => voz.plataforma.find((x) => x.clave === clave);
  const b5 = (valorDe(ef, 'B5') ?? {}) as ValorValores;
  const valores = Object.entries(b5).map(([id, como]) => ({ etiqueta: preguntaPorId.get('B5')?.opciones?.find((o) => o.id === id)?.etiqueta ?? id, como }));
  const eslogan = voz.esloganes[Math.min(proyecto.esloganElegido ?? 0, voz.esloganes.length - 1)];
  const falta = (id: string) => (
    <span className="text-texto-suave">{t('kit.plataforma.falta')} <Link to={rutaAjuste(proyecto.id, id, 'kit')}>{id} · {preguntaPorId.get(id)?.titulo}</Link></span>
  );
  const fila = (clave: string, contenido: React.ReactNode) => (
    <div key={clave} className="border-b border-borde-suave py-3 sm:grid sm:grid-cols-[14rem_1fr] sm:gap-4">
      <dt className="font-semibold">{clave}</dt>
      <dd className="mt-1 sm:mt-0">{contenido}</dd>
    </div>
  );
  const deVoz = (clave: string) => {
    const x = texto(clave);
    if (!x) return null;
    return x.texto ? <span lang="es">{x.texto}</span> : falta(x.faltan[0] ?? 'B1');
  };
  return (
    <div className="max-w-4xl">
      <dl>
        {fila(t('verbal.clave.proposito'), deVoz('proposito'))}
        {fila(t('verbal.clave.mision'), deVoz('mision'))}
        {fila(t('kit.plataforma.vision'), esReal(ef, 'B6') ? String(valorDe(ef, 'B6')) : falta('B6'))}
        {fila(t('kit.plataforma.valores'), valores.length
          ? <ul className="space-y-1">{valores.map((v) => <li key={v.etiqueta}><strong>{v.etiqueta}</strong>{v.como ? `: ${v.como}` : ''}</li>)}</ul>
          : falta('B5'))}
        {fila(t('verbal.clave.promesa'), deVoz('promesa'))}
        {fila(t('verbal.clave.posicionamiento'), deVoz('posicionamiento'))}
        {fila(t('verbal.clave.unicidad'), deVoz('unicidad'))}
        {fila(t('kit.plataforma.eslogan'), eslogan ? <span lang="es">{eslogan.texto}</span> : null)}
        {fila(t('verbal.clave.pitch'), deVoz('pitch'))}
      </dl>
      <BotonLink to={`/p/${proyecto.id}/tipografia`} variante="fantasma" className="-ml-2 mt-3">{t('kit.plataforma.editar')}</BotonLink>
    </div>
  );
}
