// Mapa de color: cálido ↔ frío (x) y suave ↔ firme (y). La marca es un punto que se arrastra; los tres
// deslizadores de abajo hacen lo mismo con teclado y lector de pantalla, y agregan la intensidad (croma).
import { useRef, useState, type PointerEvent } from 'react';
import { useProyecto, useT, useTrato } from '../../app/contexto';
import { PALETAS } from '../../data';
import { describirPunto } from '../../engine/colorTarget';
import { distanciaMapa } from '../../engine/palette';
import { listaHumana } from '../../engine/explain';
import { idsSupuestos } from '../../engine/defaults';
import { useApp } from '../../store/store';
import { useCalibrado } from '../../store/useAnalisis';
import { Boton } from '../../ui/componentes';
import type { PuntoMapa } from '../../types';
import { Razones } from './Propuestas';

const LADO = 400, CENTRO = LADO / 2, RADIO = 175;
const aSvg = (p: { x: number; y: number }) => ({ cx: CENTRO + p.x * RADIO, cy: CENTRO - p.y * RADIO });
const recortar = (v: number, min = -1, max = 1) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));

export function Mapa() {
  const t = useT();
  const trato = useTrato();
  const { proyecto, analisis } = useProyecto();
  const mover = useApp((s) => s.moverObjetivo);
  const { objetivo, propuestas } = analisis.color;
  const svg = useRef<SVGSVGElement>(null);
  const [arrastre, setArrastre] = useState<PuntoMapa | null>(null);
  const punto = arrastre ?? objetivo.punto;
  const enUso = new Set(propuestas.map((p) => p.familiaId));
  const pesoCroma = useCalibrado().v['puntaje.pesoCroma'];
  const cercanas = [...PALETAS].sort((a, b) => distanciaMapa(punto, a.punto, pesoCroma) - distanciaMapa(punto, b.punto, pesoCroma)).slice(0, 3);

  const cambiar = (cambios: Partial<PuntoMapa>) => mover(proyecto.id, { ...objetivo.punto, ...cambios });
  const desdeEvento = (e: PointerEvent): PuntoMapa => {
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * LADO, y = ((e.clientY - r.top) / r.height) * LADO;
    return { x: recortar((x - CENTRO) / RADIO), y: recortar((CENTRO - y) / RADIO), croma: objetivo.punto.croma };
  };

  const marca = aSvg(punto);
  const calculado = aSvg(objetivo.calculado);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <div>
        <p className="text-center font-medium">{t('color.lab.ejeFirme')}</p>
        <div className="flex items-center gap-2">
          <span className="w-12 shrink-0 text-right font-medium">{t('color.lab.ejeCalido')}</span>
          <svg ref={svg} viewBox={`0 0 ${LADO} ${LADO}`} className="w-full touch-none select-none rounded-xl border border-borde-suave bg-superficie"
            aria-hidden="true"
            onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setArrastre(desdeEvento(e)); }}
            onPointerMove={(e) => { if (arrastre) setArrastre(desdeEvento(e)); }}
            onPointerUp={() => { if (arrastre) { mover(proyecto.id, arrastre); setArrastre(null); } }}
            onPointerCancel={() => setArrastre(null)}>
            <line x1={CENTRO} y1={10} x2={CENTRO} y2={LADO - 10} stroke="var(--borde-suave)" strokeWidth={2} />
            <line x1={10} y1={CENTRO} x2={LADO - 10} y2={CENTRO} stroke="var(--borde-suave)" strokeWidth={2} />
            {PALETAS.map((f) => {
              const c = aSvg(f.punto);
              return (
                <g key={f.id}>
                  <title>{f.nombre}</title>
                  <circle cx={c.cx} cy={c.cy} r={enUso.has(f.id) ? 13 : 9} fill={f.colores.principal}
                    stroke={enUso.has(f.id) ? 'var(--texto)' : 'var(--borde-fuerte)'} strokeWidth={enUso.has(f.id) ? 3 : 1.5} />
                </g>
              );
            })}
            {objetivo.manual && <circle cx={calculado.cx} cy={calculado.cy} r={10} fill="none" stroke="var(--texto-suave)" strokeWidth={2.5} strokeDasharray="4 4" />}
            <circle cx={marca.cx} cy={marca.cy} r={18} fill="var(--acento)" fillOpacity={0.18} stroke="var(--acento)" strokeWidth={3} className="cursor-grab" />
            <circle cx={marca.cx} cy={marca.cy} r={5} fill="var(--acento)" />
          </svg>
          <span className="w-12 shrink-0 font-medium">{t('color.lab.ejeFrio')}</span>
        </div>
        <p className="text-center font-medium">{t('color.lab.ejeSuave')}</p>
        <p className="mt-2 text-texto-suave">{t('color.lab.leyendaMapa')}</p>
      </div>

      <div className="space-y-4">
        <p className="text-lg" aria-live="polite">{t('color.lab.zona', { zona: describirPunto(punto, trato) })}</p>
        <p>{t('color.lab.familiasCercanas', { familias: listaHumana(cercanas.map((f) => f.nombre)) })}</p>
        <fieldset className="space-y-3">
          <legend className="font-semibold">{t('color.lab.moverTitulo')}</legend>
          <Deslizador id="mapa-x" etiqueta={t('color.lab.ejeX')} izquierda={t('color.lab.ejeCalido')} derecha={t('color.lab.ejeFrio')}
            valor={objetivo.punto.x} min={-1} onChange={(x) => cambiar({ x })} />
          <Deslizador id="mapa-y" etiqueta={t('color.lab.ejeY')} izquierda={t('color.lab.ejeSuave')} derecha={t('color.lab.ejeFirme')}
            valor={objetivo.punto.y} min={-1} onChange={(y) => cambiar({ y })} />
          <Deslizador id="mapa-c" etiqueta={t('color.lab.ejeCroma')} izquierda={t('color.lab.cromaBaja')} derecha={t('color.lab.cromaAlta')}
            valor={objetivo.punto.croma} min={0} onChange={(croma) => cambiar({ croma })} />
        </fieldset>
        {objetivo.manual && (
          <Boton onClick={() => mover(proyecto.id)}>{t('color.lab.volverCalculado')}</Boton>
        )}
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-acento underline underline-offset-2">{t('color.lab.porQuePunto')}</summary>
          <p className="mt-1">{t('color.lab.formula', { e: pct(objetivo.pesos.E), p: pct(objetivo.pesos.P), a: pct(objetivo.pesos.A), n: pct(objetivo.pesos.N) })}</p>
          <Razones razones={objetivo.razones} supuestas={idsSupuestos(analisis.efectivas)} />
        </details>
      </div>
    </div>
  );
}

const pct = (v: number) => Math.round(v * 100);

function Deslizador({ id, etiqueta, izquierda, derecha, valor, min, onChange }: {
  id: string; etiqueta: string; izquierda: string; derecha: string; valor: number; min: number; onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">{etiqueta}</label>
      <input id={id} type="range" min={min * 100} max={100} step={5} value={Math.round(valor * 100)}
        aria-valuetext={`${Math.round(valor * 100)}`} className="block min-h-11 w-full accent-[var(--acento)]"
        onChange={(e) => onChange(Number(e.target.value) / 100)} />
      <div className="flex justify-between text-texto-suave" aria-hidden="true"><span>{izquierda}</span><span>{derecha}</span></div>
    </div>
  );
}
