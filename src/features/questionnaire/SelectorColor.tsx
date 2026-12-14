// Selector de color accesible: rueda nativa, campo HEX y muestras con nombre. Cada color elegido lleva nombre y HEX.
import { useId, useState } from 'react';
import { useT } from '../../app/contexto';
import { NOMBRES_COLOR } from '../../data';
import { nombreDeColor, normalizarHex } from '../../engine/colorUtil';
import { Boton, Muestra } from '../../ui/componentes';
import { IconoCerrar, IconoMas } from '../../ui/Iconos';

export function SelectorColor({ etiqueta, colores, maximo, onCambio }: { etiqueta: string; colores: string[]; maximo: number; onCambio: (c: string[]) => void }) {
  const t = useT();
  const id = useId();
  const [hex, setHex] = useState('');
  const [rueda, setRueda] = useState('#2C5B4F');
  const [error, setError] = useState(false);
  const lleno = colores.length >= maximo;

  const agregar = (valor: string) => {
    const h = normalizarHex(valor);
    if (!h) { setError(true); return; }
    setError(false);
    if (colores.includes(h) || lleno) return;
    onCambio([...colores, h]);
    setHex('');
  };

  return (
    <fieldset className="rounded-xl border border-borde-suave bg-superficie p-4">
      <legend className="px-1 font-semibold">{etiqueta}</legend>
      {colores.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {colores.map((c) => (
            <li key={c} className="flex items-center gap-1 rounded-lg border border-borde-suave py-1 pl-2">
              <Muestra hex={c} tamano="sm" />
              <button type="button" onClick={() => onCambio(colores.filter((x) => x !== c))}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-superficie-2" aria-label={t('entradas.colorQuitar', { nombre: nombreDeColor(c), hex: c })}>
                <IconoCerrar />
              </button>
            </li>
          ))}
        </ul>
      )}
      {lleno ? <p className="text-texto-suave">{t('entradas.colorLleno')}</p> : (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor={`${id}-rueda`} className="block">{t('entradas.colorRueda')}</label>
            <div className="mt-1 flex items-center gap-2">
              <input id={`${id}-rueda`} type="color" value={rueda} onChange={(e) => setRueda(e.target.value.toUpperCase())}
                className="h-11 w-16 cursor-pointer rounded-lg border border-borde-fuerte bg-superficie p-1" />
              <Boton onClick={() => agregar(rueda)}><IconoMas /> {t('entradas.colorAgregar')}</Boton>
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-hex`} className="block">{t('entradas.colorHex')}</label>
            <div className="mt-1 flex items-center gap-2">
              <input id={`${id}-hex`} value={hex} placeholder="#1F3A5F" spellCheck={false} autoComplete="off" aria-invalid={error} aria-describedby={error ? `${id}-error` : undefined}
                onChange={(e) => { setHex(e.target.value); setError(false); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregar(hex); } }}
                className="min-h-11 w-32 rounded-lg border border-borde-fuerte bg-superficie px-3 font-mono" />
              <Boton onClick={() => agregar(hex)}>{t('entradas.agregar')}</Boton>
            </div>
          </div>
        </div>
      )}
      {error && <p id={`${id}-error`} role="alert" className="mt-2 text-error">{t('entradas.colorInvalido')}</p>}
      {!lleno && (
        <details className="mt-3">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-acento underline underline-offset-2">{t('entradas.colorMuestras')}</summary>
          <ul className="mt-2 flex flex-wrap gap-2">
            {NOMBRES_COLOR.map((c) => (
              <li key={c.hex}>
                <button type="button" onClick={() => agregar(c.hex)} disabled={colores.includes(c.hex)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-borde-suave bg-superficie px-2 hover:bg-superficie-2 disabled:opacity-50">
                  <span className="h-6 w-6 rounded border border-borde-fuerte" style={{ backgroundColor: c.hex }} aria-hidden="true" />
                  {c.nombre} <span className="font-mono text-texto-suave">{c.hex}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </fieldset>
  );
}
