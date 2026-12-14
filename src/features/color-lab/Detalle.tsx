// Detalle de la propuesta activa: editar y fijar cada color, códigos, escalas, tonos para letras y contraste.
import { useId, useState } from 'react';
import { useProyecto, useT } from '../../app/contexto';
import { idsSupuestos } from '../../engine/defaults';
import { normalizarHex, nombreDeColor } from '../../engine/colorUtil';
import { contraste, MINIMO_TEXTO, textoRatio } from '../../engine/contrast';
import { aHex, aOk, formatoCmyk, formatoHsl, formatoOklch, formatoRgb } from '../../engine/oklch';
import { simular, type Vision } from '../../engine/cvd';
import { useApp } from '../../store/store';
import { IconoAlerta, IconoCheck, IconoError } from '../../ui/Iconos';
import { Aviso, Boton, Muestra, Subtitulo, Tarjeta } from '../../ui/componentes';
import type { ParContraste, PasoEscala, PropuestaApp, Rol } from '../../types';
import { Razones, ROLES } from './Propuestas';

export const VISIONES_UI: Vision[] = ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'grises'];
export const verComo = (colores: Record<Rol, string>, vision: Vision) =>
  Object.fromEntries(ROLES.map((r) => [r, simular(colores[r], vision)])) as Record<Rol, string>;

export function SelectorVision({ vision, onChange }: { vision: Vision; onChange: (v: Vision) => void }) {
  const t = useT();
  return (
    <fieldset>
      <legend className="font-semibold">{t('color.lab.verComo')}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {VISIONES_UI.map((v) => (
          <label key={v} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 ${vision === v ? 'border-acento bg-acento-suave font-semibold' : 'border-borde-fuerte bg-superficie'}`}>
            <input type="radio" name="vision" value={v} checked={vision === v} onChange={() => onChange(v)} className="accent-[var(--acento)]" />
            {t(`color.vision.${v}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Detalle({ p, vision }: { p: PropuestaApp; vision: Vision }) {
  const t = useT();
  const { analisis } = useProyecto();
  const supuestas = idsSupuestos(analisis.efectivas);
  const vistos = verComo(p.colores, vision);
  return (
    <div className="space-y-10">
      <section aria-labelledby="t-colores">
        <Subtitulo id="t-colores">{t('color.lab.coloresTitulo')}</Subtitulo>
        <p className="mt-1 text-texto-suave">{t('color.lab.coloresDesc')}</p>
        <ul className="mt-4 space-y-4">
          {ROLES.map((r) => <FilaColor key={`${p.estrategia}-${r}`} p={p} rol={r} visto={vistos[r]} vision={vision} supuestas={supuestas} />)}
        </ul>
        <div className="mt-4"><Aviso>{t('color.lab.notaImprenta')}</Aviso></div>
      </section>

      <section aria-labelledby="t-contraste">
        <Subtitulo id="t-contraste">{t('color.lab.contrasteTitulo')}</Subtitulo>
        <p className="mt-1 text-texto-suave">{t('color.lab.contrasteDesc')}</p>
        <MatrizContraste p={p} colores={vistos} />
      </section>
    </div>
  );
}

function FilaColor({ p, rol, visto, vision, supuestas }: { p: PropuestaApp; rol: Rol; visto: string; vision: Vision; supuestas: string[] }) {
  const t = useT();
  const { proyecto } = useProyecto();
  const fijar = useApp((s) => s.fijarColor);
  const [abierto, setAbierto] = useState(false);
  const hex = p.colores[rol];
  const fijo = p.fijos[rol];
  const bloqueado = fijo === 'bloqueado';
  const nombreRol = t(`color.rol.${rol}`);
  const panel = useId();
  const tono = p.tonosTexto[rol];
  const escala = p.escalas[rol];
  return (
    <Tarjeta as="li">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">{nombreRol}</h3>
          <Muestra hex={hex} />
          {vision !== 'normal' && <p className="mt-1 text-texto-suave">{t('color.lab.seVeComo', { vision: t(`color.vision.${vision}`) })} <Muestra hex={visto} tamano="sm" /></p>}
          {fijo && <p className="mt-1"><strong>{t(`color.lab.fijo.${fijo}`)}</strong></p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {fijo !== 'obligatorio' && fijo !== 'favorito' && (
            <Boton aria-pressed={bloqueado} onClick={() => fijar(proyecto.id, p.estrategia, rol, bloqueado ? null : hex)}
              aria-label={t(bloqueado ? 'color.lab.liberarAria' : 'color.lab.fijarAria', { rol: nombreRol })}>
              {t(bloqueado ? 'color.lab.liberar' : 'color.lab.fijar')}
            </Boton>
          )}
          <Boton aria-expanded={abierto} aria-controls={panel} onClick={() => setAbierto(!abierto)}>
            {t(abierto ? 'color.lab.cerrarEditor' : 'color.lab.editar')}
          </Boton>
        </div>
      </div>

      <Razones razones={p.razonesColor[rol] ?? []} supuestas={supuestas} />

      {tono && (
        <p className="mt-3">
          <strong>{t('color.lab.paraLetras')}:</strong> <Muestra hex={tono} tamano="sm" /> · {t('color.lab.paraLetrasDesc', { rol: nombreRol.toLocaleLowerCase('es'), ratio: textoRatio(contraste(tono, p.colores.neutro_claro)) })}
        </p>
      )}

      {abierto && (
        <div id={panel} className="mt-4 space-y-4 border-t border-borde-suave pt-4">
          <Editor hex={hex} nombreRol={nombreRol} onCambio={(nuevo) => fijar(proyecto.id, p.estrategia, rol, nuevo)} />
          <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr]">
            {([['HEX', hex], ['RGB', formatoRgb(hex)], ['HSL', formatoHsl(hex)], ['OKLCH', formatoOklch(hex)], [t('color.lab.cmyk'), formatoCmyk(hex)]] as const).map(([k, v]) => (
              <div key={k} className="contents"><dt className="font-medium">{k}</dt><dd className="font-mono">{v}</dd></div>
            ))}
          </dl>
          {escala && (
            <div>
              <h4 className="font-semibold">{t('color.lab.escala')}</h4>
              <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {(Object.keys(escala) as unknown as PasoEscala[]).map((paso) => (
                  <li key={paso} className="flex items-center gap-2">
                    <span className="h-8 w-8 shrink-0 rounded border border-borde-fuerte" style={{ backgroundColor: escala[paso] }} aria-hidden="true" />
                    <span><span className="font-medium">{paso}</span> <span className="font-mono text-texto-suave">{escala[paso]}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

function Editor({ hex, nombreRol, onCambio }: { hex: string; nombreRol: string; onCambio: (hex: string) => void }) {
  const t = useT();
  const id = useId();
  const o = aOk(hex);
  const [texto, setTexto] = useState(hex);
  const [error, setError] = useState(false);
  // Si el color cambia por fuera (otra opción, deslizadores), el campo HEX lo sigue.
  const [previo, setPrevio] = useState(hex);
  if (previo !== hex) { setPrevio(hex); setTexto(hex); setError(false); }
  const aplicarTexto = () => {
    const h = normalizarHex(texto);
    setError(!h);
    if (h && h !== hex) onCambio(h);
  };
  const deslizadores = [
    { clave: 'luminosidad', valor: Math.round(o.l * 100), max: 100, aplicar: (v: number) => aHex({ ...o, l: v / 100 }) },
    { clave: 'croma', valor: Math.round(o.c * 100), max: 37, aplicar: (v: number) => aHex({ ...o, c: v / 100 }) },
    { clave: 'tono', valor: Math.round(o.h), max: 359, aplicar: (v: number) => aHex({ ...o, h: v }) },
  ];
  return (
    <fieldset className="space-y-3">
      <legend className="font-semibold">{t('color.lab.editorTitulo', { rol: nombreRol })}</legend>
      <p className="text-texto-suave">{t('color.lab.editadoFija')}</p>
      {deslizadores.map((d) => (
        <div key={d.clave}>
          <label htmlFor={`${id}-${d.clave}`} className="flex justify-between font-medium"><span>{t(`color.lab.${d.clave}`)}</span><span className="tabular-nums">{d.valor}</span></label>
          <input id={`${id}-${d.clave}`} type="range" min={0} max={d.max} step={1} value={d.valor} className="min-h-11 w-full accent-[var(--acento)]"
            onChange={(e) => { const nuevo = d.aplicar(Number(e.target.value)); setTexto(nuevo); setError(false); onCambio(nuevo); }} />
        </div>
      ))}
      <div>
        <label htmlFor={`${id}-hex`} className="font-medium">{t('color.lab.hex')}</label>
        <div className="mt-1 flex flex-wrap gap-2">
          <input id={`${id}-hex`} value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={aplicarTexto}
            onKeyDown={(e) => { if (e.key === 'Enter') aplicarTexto(); }}
            aria-invalid={error} aria-describedby={error ? `${id}-error` : undefined}
            className="min-h-11 w-40 rounded-lg border border-borde-fuerte bg-superficie px-3 font-mono" />
          <Boton onClick={aplicarTexto}>{t('color.lab.aplicar')}</Boton>
        </div>
        {error && <p id={`${id}-error`} role="alert" className="mt-1 flex items-center gap-2 text-error"><IconoError /> {t('color.lab.hexInvalido')}</p>}
      </div>
    </fieldset>
  );
}

const ICONO_NIVEL = { AAA: IconoCheck, AA: IconoCheck, AA_grande: IconoAlerta, falla: IconoError };

export function MatrizContraste({ p, colores }: { p: PropuestaApp; colores: Record<Rol, string> }) {
  const t = useT();
  const clave = (a: Rol, b: Rol) => [a, b].sort().join('+');
  const recomendados = new Set([clave('neutro_oscuro', 'neutro_claro'), clave(p.textoSobrePrincipal, 'principal')]);
  const filas: (ParContraste & { recomendado: boolean })[] = p.contraste.map((par) => {
    const ratio = contraste(colores[par.par[0]], colores[par.par[1]]);
    return { ...par, ratio, nivel: ratio >= 7 ? 'AAA' : ratio >= MINIMO_TEXTO ? 'AA' : ratio >= 3 ? 'AA_grande' : 'falla', recomendado: recomendados.has(clave(...par.par)) };
  });
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-left">
        <caption className="sr-only">{t('color.lab.contrasteTitulo')}</caption>
        <thead>
          <tr className="border-b border-borde-fuerte">
            <th scope="col" className="py-2 pr-3">{t('color.lab.par')}</th>
            <th scope="col" className="py-2 pr-3">{t('color.lab.muestra')}</th>
            <th scope="col" className="py-2 pr-3">{t('color.lab.razon')}</th>
            <th scope="col" className="py-2">{t('color.lab.nivel')}</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const Icono = ICONO_NIVEL[f.nivel];
            // Texto sobre fondo: en el par recomendado con el principal, el neutro va encima del principal.
            const [a, b] = f.recomendado && f.par.includes('principal') ? [p.textoSobrePrincipal, 'principal' as Rol] : f.par;
            return (
              <tr key={f.par.join('-')} className="border-b border-borde-suave">
                <th scope="row" className="py-2 pr-3 font-normal">
                  {t('color.lab.parTexto', { texto: t(`color.rol.${a}`), fondo: t(`color.rol.${b}`) })}
                  {f.recomendado && <span className="block font-medium">{t('color.lab.recomendadoTexto')}</span>}
                </th>
                <td className="py-2 pr-3">
                  <span className="inline-flex min-h-11 items-center rounded-md border border-borde-suave px-3 text-lg font-semibold" style={{ color: colores[a], backgroundColor: colores[b] }}
                    aria-label={`${nombreDeColor(colores[a])} ${t('color.lab.sobre')} ${nombreDeColor(colores[b])}`}>Aa</span>
                </td>
                <td className="py-2 pr-3 font-mono tabular-nums">{textoRatio(f.ratio)}:1</td>
                <td className="py-2"><span className="inline-flex items-center gap-2"><Icono className={f.nivel === 'falla' ? 'text-error' : f.nivel === 'AA_grande' ? 'text-aviso' : 'text-exito'} />{t(`color.lab.niveles.${f.nivel}`)}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
