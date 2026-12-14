// Laboratorio de color: mapa, cuatro propuestas, detalle editable, contraste, daltonismo, aplicaciones y comparador A/B.
import { useState } from 'react';
import { useProyecto, useT, useTrato } from '../../app/contexto';
import { nichoPorId } from '../../data';
import { simular, type Vision } from '../../engine/cvd';
import { Aviso, BotonLink, Subtitulo, Titulo } from '../../ui/componentes';
import type { Estrategia, PropuestaApp } from '../../types';
import { Aplicacion, Aplicaciones, type DatosPieza, type Pieza } from './Aplicaciones';
import { Detalle, SelectorVision, verComo } from './Detalle';
import { Mapa } from './Mapa';
import { useFuentesPar } from '../typography/cargarFuentes';
import { BarraProporcion, propuestaActiva, Propuestas } from './Propuestas';

export function LaboratorioColor() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const { propuestas } = analisis.color;
  const [vision, setVision] = useState<Vision>('normal');
  const activa = propuestaActiva(propuestas, proyecto.propuestaElegidaId);
  const nombreActiva = t(`color.estrategia.nombre.${activa.estrategia}`);
  const nicho = nichoPorId.get(proyecto.nicho);
  const trato = useTrato();
  const legal = trato === 'usted' ? nicho?.colombiaUsted ?? nicho?.colombia : nicho?.colombia;
  // Los bocetos usan el par tipográfico activo; se descarga al abrir esta pantalla.
  const fuentes = analisis.tipografia.activo;
  useFuentesPar(fuentes);

  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <Titulo>{t('color.titulo')}</Titulo>
        <p className="mt-3 text-lg">{t('color.lab.intro')}</p>
        {!analisis.personalidad.hayDatos && <div className="mt-4"><Aviso>{t('color.lab.pocosDatos')}</Aviso></div>}
      </header>

      <section aria-labelledby="t-mapa">
        <Subtitulo id="t-mapa">{t('color.lab.mapaTitulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('color.lab.mapaDesc')}</p>
        <div className="mt-4"><Mapa /></div>
      </section>

      <section aria-labelledby="t-propuestas">
        <Subtitulo id="t-propuestas">{t('color.lab.propuestasTitulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('color.lab.propuestasDesc')}</p>
        <div className="mt-4"><Propuestas /></div>
      </section>

      <section aria-labelledby="t-detalle" className="space-y-6">
        <div>
          <Subtitulo id="t-detalle">{t('color.lab.detalleTitulo', { nombre: nombreActiva })}</Subtitulo>
          <p className="mt-1 max-w-3xl text-texto-suave">{t('color.lab.detalleDesc')}</p>
        </div>
        <SelectorVision vision={vision} onChange={setVision} />
        {vision !== 'normal' && (
          <Aviso>{activa.alertasDaltonismo.length ? t('color.lab.visionConAlertas') : t('color.lab.sinAlertas')}</Aviso>
        )}
        <Detalle p={activa} vision={vision} />
      </section>

      <section aria-labelledby="t-aplicaciones">
        <Subtitulo id="t-aplicaciones">{t('color.lab.aplicacionesTitulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('color.lab.aplicacionesDesc', { vision: t(`color.vision.${vision}`) })}</p>
        {nicho && legal && (
          <div className="mt-4 max-w-3xl">
            <Aviso tipo="aviso">
              <p><strong>{t('color.lab.legalTitulo', { nicho: nicho.nombreCorto })}</strong> {legal}</p>
              {nicho.fuentes && nicho.fuentes.length > 0 && (
                <ul className="mt-1 list-disc pl-5">{nicho.fuentes.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noreferrer">{f.texto}</a></li>)}</ul>
              )}
            </Aviso>
          </div>
        )}
        <div className="mt-6"><Aplicaciones datos={datosPieza(activa, vision, proyecto.nombre, proyecto.nicho, fuentes)} propuesta={nombreActiva} /></div>
      </section>

      <section aria-labelledby="t-comparar">
        <Subtitulo id="t-comparar">{t('color.lab.comparadorTitulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('color.lab.comparadorDesc')}</p>
        <Comparador propuestas={propuestas} vision={vision} />
      </section>

      <nav className="flex flex-wrap gap-3 border-t border-borde-suave pt-6" aria-label={t('pasos.navegacion')}>
        <BotonLink to="../diagnostico">{t('pasos.diagnostico')}</BotonLink>
        <BotonLink to="../tipografia" variante="primario">{t('color.lab.siguiente')}</BotonLink>
      </nav>
    </div>
  );
}

export function datosPieza(p: PropuestaApp, vision: Vision, nombre: string, nicho: string, fuentes?: { titulos: string; texto: string }): DatosPieza {
  const tonos = Object.fromEntries(Object.entries(p.tonosTexto).map(([r, h]) => [r, simular(h!, vision)]));
  return { colores: verComo(p.colores, vision), tonos, nombre, nicho, fuentes };
}

function Comparador({ propuestas, vision }: { propuestas: PropuestaApp[]; vision: Vision }) {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const [a, setA] = useState<Estrategia>(propuestas[0].estrategia);
  const [b, setB] = useState<Estrategia>(propuestas[2].estrategia);
  const [pieza, setPieza] = useState<Pieza>('post');
  const lados = [{ id: 'A', valor: a, cambiar: setA }, { id: 'B', valor: b, cambiar: setB }];
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap gap-4">
        {lados.map((l) => (
          <div key={l.id}>
            <label htmlFor={`comparar-${l.id}`} className="block font-medium">{t('color.lab.comparadorLado', { lado: l.id })}</label>
            <select id={`comparar-${l.id}`} value={l.valor} onChange={(e) => l.cambiar(e.target.value as Estrategia)}
              className="mt-1 min-h-11 rounded-lg border border-borde-fuerte bg-superficie px-3">
              {propuestas.map((p) => <option key={p.estrategia} value={p.estrategia}>{t(`color.estrategia.nombre.${p.estrategia}`)}</option>)}
            </select>
          </div>
        ))}
        <div>
          <label htmlFor="comparar-pieza" className="block font-medium">{t('color.lab.comparadorPieza')}</label>
          <select id="comparar-pieza" value={pieza} onChange={(e) => setPieza(e.target.value as Pieza)}
            className="mt-1 min-h-11 rounded-lg border border-borde-fuerte bg-superficie px-3">
            {(['post', 'tarjeta', 'web', 'etiqueta', 'fachada', 'camiseta', 'boton'] as Pieza[]).map((p) => <option key={p} value={p}>{t(`color.mockup.nombre.${p}`)}</option>)}
          </select>
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {lados.map((l) => {
          const p = propuestas.find((x) => x.estrategia === l.valor)!;
          const nombre = t(`color.estrategia.nombre.${p.estrategia}`);
          return (
            <figure key={l.id} className="space-y-3">
              <figcaption className="font-semibold">{t('color.lab.comparadorLado', { lado: l.id })}: {nombre}</figcaption>
              <Aplicacion pieza={pieza} datos={datosPieza(p, vision, proyecto.nombre, proyecto.nicho, analisis.tipografia.activo)} propuesta={nombre} />
              <BarraProporcion p={p} />
            </figure>
          );
        })}
      </div>
    </div>
  );
}
