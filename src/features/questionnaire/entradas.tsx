// Un componente por tipo de respuesta. Todos son controles nativos con etiqueta, para teclado y lectores de pantalla.
import { useId, useMemo, useState, type ReactNode } from 'react';
import { useProyecto, useT } from '../../app/contexto';
import { EMOCIONES, NICHOS } from '../../data';
import { valorDe, type Validacion } from '../../engine/recorrido';
import { Aviso, Boton, Muestra } from '../../ui/componentes';
import { IconoAbajo, IconoArriba, IconoCerrar, IconoCheck, IconoMas, IconoSubir } from '../../ui/Iconos';
import { NichoIcono } from '../projects/NichoIcono';
import { DibujoPar } from './ParesVisuales';
import { SelectorColor } from './SelectorColor';
import { leerImagen } from './imagen';
import type {
  Opcion, PreguntaApp, ValorActivos, ValorArquetipo, ValorCliente, ValorColoresMarca, ValorCompetidores, ValorDeslizadores,
  ValorNicho, ValorNombre, ValorPares, ValorRaices, ValorSector, ValorSiNo, ValorUnicidad, ValorValores,
} from '../../types';

export interface PropsEntrada { p: PreguntaApp; valor: unknown; cambiar: (v: unknown) => void; errores: Validacion[]; idTitulo: string }

const campo = 'w-full rounded-lg border border-borde-fuerte bg-superficie px-3 py-2 min-h-11';
const chip = 'group inline-flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-full border border-borde-fuerte bg-superficie px-4 py-1 has-checked:border-acento has-checked:bg-acento-suave has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-acento has-disabled:cursor-not-allowed has-disabled:opacity-50';
const tarjeta = 'group flex cursor-pointer gap-3 rounded-xl border border-borde-fuerte bg-superficie p-4 has-checked:border-acento has-checked:bg-acento-suave has-checked:ring-2 has-checked:ring-acento has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-acento';
const Check = () => <IconoCheck className="hidden shrink-0 text-acento group-has-checked:inline" />;

const arr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);
const obj = <T,>(v: unknown, porDefecto: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? ({ ...porDefecto, ...(v as object) } as T) : porDefecto);
const alternar = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);

function Etiqueta({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return <label htmlFor={htmlFor} className="mb-1 block font-medium">{children}</label>;
}

function Contador({ n, max }: { n: number; max: number }) {
  const t = useT();
  return <p className="text-texto-suave" aria-live="polite">{t('cuestionario.seleccion', { n, max })}</p>;
}

/** Chips de selección múltiple con límite. */
function Chips({ opciones, elegidas, max, onCambio, etiquetaGrupo, deshabilitadas = [] }: {
  opciones: Opcion[]; elegidas: string[]; max?: number; onCambio: (ids: string[]) => void; etiquetaGrupo: string; deshabilitadas?: string[];
}) {
  const lleno = max !== undefined && elegidas.length >= max;
  return (
    <div role="group" aria-label={etiquetaGrupo}>
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => {
          const marcada = elegidas.includes(o.id);
          return (
            <label key={o.id} className={chip}>
              <input type="checkbox" className="sr-only" checked={marcada} disabled={!marcada && (lleno || deshabilitadas.includes(o.id))}
                onChange={() => onCambio(alternar(elegidas, o.id))} />
              <Check />{o.etiqueta}
            </label>
          );
        })}
      </div>
      {max !== undefined && <div className="mt-2"><Contador n={elegidas.length} max={max} /></div>}
    </div>
  );
}

// ───────── Texto ─────────
function EntradaTexto({ valor, cambiar, idTitulo, largo }: PropsEntrada & { largo?: boolean }) {
  return <textarea aria-labelledby={idTitulo} rows={largo ? 6 : 3} className={campo} value={typeof valor === 'string' ? valor : ''} onChange={(e) => cambiar(e.target.value)} />;
}

function EntradaNombre({ valor, cambiar, idTitulo }: PropsEntrada) {
  const t = useT();
  const v = obj<ValorNombre>(valor, { texto: '', sinNombre: false });
  return (
    <div className="max-w-md">
      <input aria-labelledby={idTitulo} className={campo} value={v.texto} disabled={v.sinNombre} placeholder={t('entradas.nombrePlaceholder')} autoComplete="off"
        onChange={(e) => cambiar({ ...v, texto: e.target.value })} />
      <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" className="h-5 w-5 accent-[var(--acento)]" checked={v.sinNombre} onChange={(e) => cambiar({ ...v, sinNombre: e.target.checked })} />
        {t('entradas.sinNombre')}
      </label>
    </div>
  );
}

function EntradaNicho({ valor, cambiar, idTitulo }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorNicho>(valor, { nicho: '', frase: '' });
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-labelledby={idTitulo} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {NICHOS.map((n) => (
          <label key={n.id} className={tarjeta + ' items-center py-3'}>
            <input type="radio" name={`${id}-nicho`} className="sr-only" checked={v.nicho === n.id} onChange={() => cambiar({ ...v, nicho: n.id })} />
            <NichoIcono nicho={n.id} className="shrink-0 text-acento" />{n.nombreCorto}
          </label>
        ))}
      </div>
      <div>
        <Etiqueta htmlFor={`${id}-frase`}>{t('entradas.nichoFrase')}</Etiqueta>
        <textarea id={`${id}-frase`} rows={2} className={campo} value={v.frase} onChange={(e) => cambiar({ ...v, frase: e.target.value })} />
      </div>
    </div>
  );
}

// ───────── Opciones ─────────
function EntradaUnica({ p, valor, cambiar, idTitulo }: PropsEntrada) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={idTitulo} className="grid gap-2 sm:grid-cols-2">
      {(p.opciones ?? []).map((o) => (
        <label key={o.id} className={tarjeta + ' items-center'}>
          <input type="radio" name={id} className="sr-only" checked={valor === o.id} onChange={() => cambiar(o.id)} />
          <Check />{o.etiqueta}
        </label>
      ))}
    </div>
  );
}

function EntradaMultiple({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  return (
    <div className="space-y-2">
      <Chips opciones={p.opciones ?? []} elegidas={arr(valor)} max={p.maxSeleccion} onCambio={cambiar} etiquetaGrupo={p.titulo} />
      {p.tipo === 'multiple' && !p.maxSeleccion && <p className="text-texto-suave">{t('cuestionario.ningunaAplica')}</p>}
    </div>
  );
}

function EntradaEmociones({ p, valor, cambiar }: PropsEntrada) {
  const opciones = EMOCIONES.map((e) => ({ id: e.id, etiqueta: e.etiqueta }));
  return <Chips opciones={opciones} elegidas={arr(valor)} max={p.maxSeleccion ?? 3} onCambio={cambiar} etiquetaGrupo={p.titulo} />;
}

// ───────── Deslizadores ─────────
export function textoDeslizador(v: number | undefined, izq: string, der: string, t: ReturnType<typeof useT>): string {
  if (v === undefined || v === 4) return t('entradas.deslizadorCentro');
  const polo = (v < 4 ? izq : der).toLowerCase();
  const d = Math.abs(v - 4);
  return t(d === 3 ? 'entradas.deslizadorTotal' : d === 2 ? 'entradas.deslizadorBastante' : 'entradas.deslizadorAlgo', { polo });
}

function EntradaDeslizadores({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorDeslizadores>(valor, {});
  return (
    <div className="space-y-6">
      {(p.deslizadores ?? []).map((d) => {
        const actual = v[d.id];
        const texto = textoDeslizador(actual, d.izquierda.etiqueta, d.derecha.etiqueta, t);
        return (
          <div key={d.id}>
            <label htmlFor={`${id}-${d.id}`} className="sr-only">{d.izquierda.etiqueta} o {d.derecha.etiqueta}</label>
            <div className="flex justify-between gap-4 font-medium" aria-hidden="true"><span>{d.izquierda.etiqueta}</span><span className="text-right">{d.derecha.etiqueta}</span></div>
            <input id={`${id}-${d.id}`} type="range" min={1} max={7} step={1} value={actual ?? 4} aria-valuetext={`${actual ?? 4} de 7, ${texto}`}
              onChange={(e) => cambiar({ ...v, [d.id]: Number(e.target.value) })} className="mt-1 h-11 w-full cursor-pointer" />
            <p className="text-texto-suave" aria-hidden="true">{actual === undefined ? t('entradas.deslizadorSinMover') : `${actual} de 7 · ${texto}`}</p>
          </div>
        );
      })}
    </div>
  );
}

// ───────── Imágenes y colores ─────────
function SubirImagen({ etiqueta, alLeer }: { etiqueta: string; alLeer: (r: { miniatura: string; colores: string[] }) => void }) {
  const t = useT();
  const id = useId();
  const [estado, setEstado] = useState<'' | 'leyendo' | 'error'>('');
  return (
    <div>
      <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-borde-fuerte bg-superficie px-4 font-medium hover:bg-superficie-2 has-focus-visible:outline-3 has-focus-visible:outline-acento">
        <IconoSubir /> {etiqueta}
        <input id={id} type="file" accept="image/*" className="sr-only" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setEstado('leyendo');
          try { alLeer(await leerImagen(f)); setEstado(''); } catch { setEstado('error'); }
        }} />
      </label>
      <p role="status" className="mt-1">{estado === 'leyendo' ? t('entradas.imagenLeyendo') : ''}</p>
      {estado === 'error' && <Aviso tipo="error" rol="alert">{t('entradas.imagenError')}</Aviso>}
    </div>
  );
}

/** Colores detectados en una imagen: cada uno se agrega o se quita con un botón que dice nombre y HEX. */
function ColoresDetectados({ detectados, elegidos, onCambio }: { detectados: string[]; elegidos: string[]; onCambio: (c: string[]) => void }) {
  if (!detectados.length) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {detectados.map((c) => (
        <li key={c}>
          <button type="button" aria-pressed={elegidos.includes(c)} onClick={() => onCambio(alternar(elegidos, c))}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-borde-fuerte bg-superficie px-2 aria-pressed:border-acento aria-pressed:bg-acento-suave">
            {elegidos.includes(c) && <IconoCheck className="text-acento" />}<Muestra hex={c} tamano="sm" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function EntradaActivos({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const v = obj<ValorActivos>(valor, { colores: [], conservar: [] });
  const [detectados, setDetectados] = useState<string[]>([]);
  return (
    <div className="space-y-5">
      <SubirImagen etiqueta={t('entradas.activosSubir')} alLeer={(r) => { setDetectados(r.colores); cambiar({ ...v, miniatura: r.miniatura }); }} />
      {v.miniatura && (
        <div className="flex items-center gap-3">
          <img src={v.miniatura} alt={t('entradas.miniatura')} className="h-20 w-auto rounded-lg border border-borde-suave" />
          <Boton onClick={() => cambiar({ ...v, miniatura: undefined })}><IconoCerrar /> {t('entradas.quitarImagen')}</Boton>
        </div>
      )}
      {detectados.length > 0 && (<div><p className="mb-2">{t('entradas.activosDetectados')}</p><ColoresDetectados detectados={detectados} elegidos={v.colores} onCambio={(c) => cambiar({ ...v, colores: c })} /></div>)}
      <SelectorColor etiqueta={t('entradas.activosColores')} colores={v.colores} maximo={6} onCambio={(c) => cambiar({ ...v, colores: c })} />
      <div>
        <p className="mb-2 font-medium">{t('entradas.activosConservar')}</p>
        <Chips opciones={p.casillas ?? []} elegidas={v.conservar} onCambio={(c) => cambiar({ ...v, conservar: c })} etiquetaGrupo={t('entradas.activosConservar')} />
      </div>
    </div>
  );
}

function EntradaSector({ valor, cambiar }: PropsEntrada) {
  const t = useT();
  const v = obj<ValorSector>(valor, { colores: [] });
  const [detectados, setDetectados] = useState<string[]>([]);
  const miniaturas = v.miniaturas ?? [];
  return (
    <div className="space-y-5">
      <SubirImagen etiqueta={t('entradas.sectorSubir')} alLeer={(r) => { setDetectados(r.colores); cambiar({ ...v, miniaturas: [...miniaturas, r.miniatura].slice(-3) }); }} />
      {miniaturas.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {miniaturas.map((m, i) => (
            <li key={i} className="flex items-center gap-2">
              <img src={m} alt={t('entradas.miniatura')} className="h-20 w-auto rounded-lg border border-borde-suave" />
              <Boton aria-label={t('entradas.quitarImagen')} onClick={() => cambiar({ ...v, miniaturas: miniaturas.filter((_, k) => k !== i) })}><IconoCerrar /></Boton>
            </li>
          ))}
        </ul>
      )}
      <ColoresDetectados detectados={detectados} elegidos={v.colores} onCambio={(c) => cambiar({ ...v, colores: c })} />
      <SelectorColor etiqueta={t('entradas.sectorColores')} colores={v.colores} maximo={8} onCambio={(c) => cambiar({ ...v, colores: c })} />
    </div>
  );
}

function EntradaColoresMarca({ valor, cambiar }: PropsEntrada) {
  const t = useT();
  const v = obj<ValorColoresMarca>(valor, { encanta: [], vetados: [] });
  return (
    <div className="space-y-4">
      <SelectorColor etiqueta={t('entradas.marcaEncanta')} colores={v.encanta} maximo={3} onCambio={(c) => cambiar({ ...v, encanta: c })} />
      <SelectorColor etiqueta={t('entradas.marcaObligatorio')} colores={v.obligatorio ? [v.obligatorio] : []} maximo={1} onCambio={(c) => cambiar({ ...v, obligatorio: c[0] })} />
      <SelectorColor etiqueta={t('entradas.marcaVetados')} colores={v.vetados} maximo={3} onCambio={(c) => cambiar({ ...v, vetados: c })} />
    </div>
  );
}

// ───────── B5: valores con su frase ─────────
function EntradaValores({ p, valor, cambiar, errores }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorValores>(valor, {});
  const elegidos = Object.keys(v);
  const setElegidos = (ids: string[]) => cambiar(Object.fromEntries(ids.map((k) => [k, v[k] ?? ''])));
  const sinFrase = new Set(errores.filter((e) => e.clave === 'validacion.valorSinFrase').map((e) => String(e.datos?.id)));
  return (
    <div className="space-y-5">
      <Chips opciones={p.opciones ?? []} elegidas={elegidos} max={p.maxSeleccion} onCambio={setElegidos} etiquetaGrupo={p.titulo} />
      {elegidos.length > 0 && (
        <ul className="space-y-3">
          {elegidos.map((k) => {
            const nombre = p.opciones?.find((o) => o.id === k)?.etiqueta ?? k;
            const falta = sinFrase.has(k);
            return (
              <li key={k}>
                <Etiqueta htmlFor={`${id}-${k}`}>{t('entradas.valoresComoSeNota', { valor: nombre })}</Etiqueta>
                <input id={`${id}-${k}`} className={campo + (falta ? ' border-error ring-2 ring-error' : '')} value={v[k]} placeholder={t('entradas.valoresPlaceholder')}
                  aria-invalid={falta} aria-describedby={falta ? `${id}-${k}-error` : undefined} onChange={(e) => cambiar({ ...v, [k]: e.target.value })} />
                {falta && <p id={`${id}-${k}-error`} className="mt-1 flex items-center gap-1 text-error"><IconoCerrar /> {t('validacion.valorSinFrase', { valor: nombre })}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function EntradaCliente({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorCliente>(valor, { rangos: [], texto: '' });
  return (
    <div className="space-y-4">
      <div><p className="mb-2 font-medium">{t('entradas.clienteEdad')}</p><Chips opciones={p.opciones ?? []} elegidas={v.rangos} onCambio={(r) => cambiar({ ...v, rangos: r })} etiquetaGrupo={t('entradas.clienteEdad')} /></div>
      <div><Etiqueta htmlFor={`${id}-t`}>{t('entradas.clienteTexto')}</Etiqueta><textarea id={`${id}-t`} rows={3} className={campo} value={v.texto} onChange={(e) => cambiar({ ...v, texto: e.target.value })} /></div>
    </div>
  );
}

function EntradaCompetidores({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorCompetidores>(valor, { competidores: [] });
  const filas = v.competidores.length ? v.competidores : [{ nombre: '', bien: '', mal: '' }];
  const max = p.maxSeleccion ?? 3;
  const set = (i: number, c: Partial<(typeof filas)[number]>) => cambiar({ competidores: filas.map((f, k) => (k === i ? { ...f, ...c } : f)) });
  return (
    <div className="space-y-4">
      {filas.map((f, i) => (
        <fieldset key={i} className="rounded-xl border border-borde-suave bg-superficie p-4">
          <legend className="px-1 font-semibold">{t('entradas.competidor', { n: i + 1 })}</legend>
          <div className="grid gap-3 md:grid-cols-3">
            <div><Etiqueta htmlFor={`${id}-${i}-n`}>{t('entradas.competidorNombre')}</Etiqueta><input id={`${id}-${i}-n`} className={campo} value={f.nombre} onChange={(e) => set(i, { nombre: e.target.value })} /></div>
            <div><Etiqueta htmlFor={`${id}-${i}-b`}>{t('entradas.competidorBien')}</Etiqueta><input id={`${id}-${i}-b`} className={campo} value={f.bien} onChange={(e) => set(i, { bien: e.target.value })} /></div>
            <div><Etiqueta htmlFor={`${id}-${i}-m`}>{t('entradas.competidorMal')}</Etiqueta><input id={`${id}-${i}-m`} className={campo} value={f.mal} onChange={(e) => set(i, { mal: e.target.value })} /></div>
          </div>
          {filas.length > 1 && <Boton className="mt-3" onClick={() => cambiar({ competidores: filas.filter((_, k) => k !== i) })}><IconoCerrar /> {t('entradas.quitarCompetidor', { n: i + 1 })}</Boton>}
        </fieldset>
      ))}
      {filas.length < max && <Boton onClick={() => cambiar({ competidores: [...filas, { nombre: '', bien: '', mal: '' }] })}><IconoMas /> {t('entradas.agregarCompetidor')}</Boton>}
    </div>
  );
}

// ───────── D4: unicidad con prueba del competidor ─────────
function EntradaUnicidad({ valor, cambiar }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const { proyecto } = useProyecto();
  const v = obj<ValorUnicidad>(valor, { categoria: '', diferencia: '', pruebas: {} });
  const competidores = ((valorDe(proyecto.respuestas, 'D1') as ValorCompetidores | undefined)?.competidores ?? []).map((c) => c.nombre.trim()).filter(Boolean);
  const nombres = competidores.length ? competidores : [t('entradas.competidorCercano')];
  const encajan = nombres.filter((n) => v.pruebas[n] === true);
  const completa = v.categoria.trim() && v.diferencia.trim();
  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-[auto_1fr] md:items-center">
        <label htmlFor={`${id}-c`} className="font-medium">{t('entradas.unicidadDe')}</label>
        <input id={`${id}-c`} className={campo} value={v.categoria} placeholder={t('entradas.unicidadCategoria')} onChange={(e) => cambiar({ ...v, categoria: e.target.value })} />
        <label htmlFor={`${id}-d`} className="font-medium md:text-right">{t('entradas.unicidadQue')}</label>
        <input id={`${id}-d`} className={campo} value={v.diferencia} placeholder={t('entradas.unicidadDiferencia')} onChange={(e) => cambiar({ ...v, diferencia: e.target.value })} />
      </div>
      {completa && (
        <div className="rounded-xl bg-superficie-2 p-4">
          <p className="text-texto-suave">{t('entradas.unicidadVista')}</p>
          <p className="text-lg font-semibold">«Somos la única marca de {v.categoria.trim()} que {v.diferencia.trim()}».</p>
        </div>
      )}
      {completa && (
        <div className="space-y-3">
          {nombres.map((n) => (
            <fieldset key={n}>
              <legend className="font-medium">{competidores.length ? t('entradas.unicidadPrueba', { competidor: n }) : t('entradas.unicidadPruebaGeneral')}</legend>
              <div className="mt-2 flex gap-2">
                {([[true, 'entradas.si'], [false, 'entradas.no']] as const).map(([b, k]) => (
                  <label key={k} className={chip}>
                    <input type="radio" name={`${id}-${n}`} className="sr-only" checked={v.pruebas[n] === b} onChange={() => cambiar({ ...v, pruebas: { ...v.pruebas, [n]: b } })} />
                    <Check />{t(k)}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {encajan.length > 0 && <Aviso tipo="aviso" rol="status">{t('entradas.unicidadFalla', { competidores: encajan.join(', ') })}</Aviso>}
          {encajan.length === 0 && nombres.every((n) => v.pruebas[n] === false) && <Aviso tipo="exito" rol="status">{t('entradas.unicidadPasa')}</Aviso>}
        </div>
      )}
    </div>
  );
}

// ───────── Listas libres (D5 y G4) ─────────
function ListaEditable({ etiqueta, items, onCambio, placeholder }: { etiqueta: string; items: string[]; onCambio: (i: string[]) => void; placeholder: string }) {
  const t = useT();
  const id = useId();
  const [nuevo, setNuevo] = useState('');
  const agregar = () => { const x = nuevo.trim(); if (x && !items.includes(x)) onCambio([...items, x]); setNuevo(''); };
  return (
    <div>
      <Etiqueta htmlFor={id}>{etiqueta}</Etiqueta>
      <div className="flex gap-2">
        <input id={id} className={campo} value={nuevo} placeholder={placeholder} onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(); } }} />
        <Boton onClick={agregar}><IconoMas /> {t('entradas.agregar')}</Boton>
      </div>
      {items.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {items.map((x) => (
            <li key={x} className="inline-flex items-center gap-1 rounded-full border border-borde-suave bg-superficie py-1 pl-4">
              {x}
              <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-superficie-2" aria-label={t('entradas.quitar', { item: x })} onClick={() => onCambio(items.filter((y) => y !== x))}><IconoCerrar /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EntradaLista({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  return <ListaEditable etiqueta={p.titulo} items={arr(valor)} onCambio={cambiar} placeholder={t('entradas.listaPlaceholder')} />;
}

function EntradaVocabulario({ valor, cambiar }: PropsEntrada) {
  const t = useT();
  const v = obj<ValorSiNo>(valor, { si: [], no: [] });
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <ListaEditable etiqueta={t('entradas.vocabularioSi')} items={v.si} onCambio={(si) => cambiar({ ...v, si })} placeholder={t('entradas.vocabularioPlaceholder')} />
      <ListaEditable etiqueta={t('entradas.vocabularioNo')} items={v.no} onCambio={(no) => cambiar({ ...v, no })} placeholder={t('entradas.vocabularioPlaceholder')} />
    </div>
  );
}

// ───────── E3: palabras SÍ y NUNCA ─────────
function EntradaSiNo({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const v = obj<ValorSiNo>(valor, { si: [], no: [] });
  const max = p.maxSeleccion ?? 3;
  return (
    <div className="space-y-6">
      <section><h2 className="mb-2 font-semibold">{t('entradas.siNoSi')}</h2>
        <Chips opciones={p.opciones ?? []} elegidas={v.si} max={max} deshabilitadas={v.no} onCambio={(si) => cambiar({ ...v, si })} etiquetaGrupo={t('entradas.siNoSi')} />
      </section>
      <section><h2 className="mb-2 font-semibold">{t('entradas.siNoNo')}</h2>
        <Chips opciones={p.opciones ?? []} elegidas={v.no} max={max} deshabilitadas={v.si} onCambio={(no) => cambiar({ ...v, no })} etiquetaGrupo={t('entradas.siNoNo')} />
      </section>
    </div>
  );
}

// ───────── E4: frases de arquetipo (el nombre no se muestra hasta el diagnóstico) ─────────
function semilla(texto: string) { let h = 2166136261; for (const c of texto) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

function EntradaArquetipo({ p, valor, cambiar, idTitulo }: PropsEntrada) {
  const t = useT();
  const { proyecto } = useProyecto();
  const v = obj<ValorArquetipo>(valor, {});
  // Orden mezclado pero estable por proyecto, para no sugerir una frase por su posición.
  const opciones = useMemo(() => [...(p.opciones ?? [])].sort((a, b) => semilla(proyecto.id + a.id) - semilla(proyecto.id + b.id)), [p.opciones, proyecto.id]);
  const tocar = (id: string) => {
    if (v.principal === id) cambiar({ principal: v.secundario, secundario: undefined });
    else if (v.secundario === id) cambiar({ ...v, secundario: undefined });
    else if (!v.principal) cambiar({ ...v, principal: id });
    else cambiar({ ...v, secundario: id });
  };
  return (
    <div className="space-y-3">
      <p className="text-texto-suave">{t('entradas.arquetipoInstruccion')}</p>
      <ul aria-labelledby={idTitulo} className="grid gap-2 sm:grid-cols-2">
        {opciones.map((o) => {
          const rol = v.principal === o.id ? 'principal' : v.secundario === o.id ? 'secundaria' : null;
          return (
            <li key={o.id}>
              <button type="button" aria-pressed={!!rol} onClick={() => tocar(o.id)}
                className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border p-4 text-left ${rol ? 'border-acento bg-acento-suave ring-2 ring-acento' : 'border-borde-fuerte bg-superficie hover:bg-superficie-2'}`}>
                <span>«{o.etiqueta}»</span>
                {rol && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-acento px-3 py-0.5 font-semibold text-sobre-acento"><IconoCheck />{t(`entradas.${rol}`)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {(v.principal || v.secundario) && <Boton onClick={() => cambiar({})}>{t('entradas.reiniciar')}</Boton>}
    </div>
  );
}

// ───────── F3: pares visuales ─────────
function EntradaPares({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorPares>(valor, {});
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {(p.deslizadores ?? []).map((par) => (
        <fieldset key={par.id}>
          <legend className="mb-2 font-semibold">{t('entradas.parElige', { a: par.izquierda.etiqueta, b: par.derecha.etiqueta })}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['izquierda', 'derecha'] as const).map((lado) => (
              <label key={lado} className={tarjeta + ' flex-col p-2'}>
                <input type="radio" name={`${id}-${par.id}`} className="sr-only" checked={v[par.id] === lado} onChange={() => cambiar({ ...v, [par.id]: lado })} />
                <DibujoPar opcion={par[lado].id} />
                <span className="flex items-center gap-1 px-1"><Check />{par[lado].etiqueta}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function EntradaRaices({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const id = useId();
  const v = obj<ValorRaices>(valor, { texto: '', chips: [] });
  return (
    <div className="space-y-4">
      <div><Etiqueta htmlFor={`${id}-t`}>{t('entradas.raicesTexto')}</Etiqueta><textarea id={`${id}-t`} rows={3} className={campo} value={v.texto} onChange={(e) => cambiar({ ...v, texto: e.target.value })} /></div>
      <div><p className="mb-2 font-medium">{t('entradas.raicesChips')}</p><Chips opciones={p.opciones ?? []} elegidas={v.chips} onCambio={(c) => cambiar({ ...v, chips: c })} etiquetaGrupo={t('entradas.raicesChips')} /></div>
    </div>
  );
}

// ───────── H1: ranking ─────────
function EntradaRanking({ p, valor, cambiar }: PropsEntrada) {
  const t = useT();
  const orden = arr(valor);
  const etiqueta = (id: string) => p.opciones?.find((o) => o.id === id)?.etiqueta ?? id;
  const mover = (i: number, d: number) => { const n = [...orden]; [n[i], n[i + d]] = [n[i + d], n[i]]; cambiar(n); };
  const disponibles = (p.opciones ?? []).filter((o) => !orden.includes(o.id));
  const botonIcono = 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-superficie-2 disabled:opacity-40';
  return (
    <div className="space-y-5">
      <div>
        <h2 className="mb-2 font-semibold">{t('entradas.rankingElegidos')}</h2>
        {orden.length === 0 ? <p className="text-texto-suave">{t('entradas.rankingVacio')}</p> : (
          <ol className="space-y-2">
            {orden.map((id, i) => (
              <li key={id} className="flex items-center gap-2 rounded-xl border border-borde-suave bg-superficie py-1 pl-4 pr-1">
                <span className="w-6 font-semibold tabular-nums">{i + 1}.</span>
                <span className="flex-1">{etiqueta(id)}</span>
                <button type="button" className={botonIcono} disabled={i === 0} aria-label={t('entradas.subir', { item: etiqueta(id) })} onClick={() => mover(i, -1)}><IconoArriba /></button>
                <button type="button" className={botonIcono} disabled={i === orden.length - 1} aria-label={t('entradas.bajar', { item: etiqueta(id) })} onClick={() => mover(i, 1)}><IconoAbajo /></button>
                <button type="button" className={botonIcono} aria-label={t('entradas.quitar', { item: etiqueta(id) })} onClick={() => cambiar(orden.filter((x) => x !== id))}><IconoCerrar /></button>
              </li>
            ))}
          </ol>
        )}
      </div>
      {disponibles.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold">{t('entradas.rankingDisponibles')}</h2>
          <ul className="flex flex-wrap gap-2">
            {disponibles.map((o) => (
              <li key={o.id}><Boton onClick={() => cambiar([...orden, o.id])}><IconoMas /> {o.etiqueta}</Boton></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Elige el componente según la variante o el tipo de la pregunta. */
export function Entrada(props: PropsEntrada) {
  const { p } = props;
  switch (p.variante) {
    case 'nombre': return <EntradaNombre {...props} />;
    case 'nicho': return <EntradaNicho {...props} />;
    case 'activos': return <EntradaActivos {...props} />;
    case 'valores': return <EntradaValores {...props} />;
    case 'cliente': return <EntradaCliente {...props} />;
    case 'competidores': return <EntradaCompetidores {...props} />;
    case 'sector': return <EntradaSector {...props} />;
    case 'unicidad': return <EntradaUnicidad {...props} />;
    case 'lista': return <EntradaLista {...props} />;
    case 'siNo': return <EntradaSiNo {...props} />;
    case 'arquetipo': return <EntradaArquetipo {...props} />;
    case 'emociones': return <EntradaEmociones {...props} />;
    case 'marca': return <EntradaColoresMarca {...props} />;
    case 'raices': return <EntradaRaices {...props} />;
    case 'vocabulario': return <EntradaVocabulario {...props} />;
    default: break;
  }
  switch (p.tipo) {
    case 'texto': return <EntradaTexto {...props} />;
    case 'textoLargo': return <EntradaTexto {...props} largo />;
    case 'unica': return <EntradaUnica {...props} />;
    case 'multiple': return <EntradaMultiple {...props} />;
    case 'deslizador': return <EntradaDeslizadores {...props} />;
    case 'pares': return <EntradaPares {...props} />;
    case 'ranking': return <EntradaRanking {...props} />;
    default: return null;
  }
}
