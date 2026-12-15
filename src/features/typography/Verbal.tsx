// Plataforma verbal, cinco eslóganes y textos de ejemplo, todos editables y con su origen.
import { useId } from 'react';
import { useProyecto, useT } from '../../app/contexto';
import { MAX_BIO, segundosDePitch } from '../../engine/voice';
import { useApp } from '../../store/store';
import { Aviso } from '../../ui/componentes';
import { TextoEditable } from './TextoEditable';
import { IdeasDeNombre } from '../ia/IdeasDeNombre';

const SEGUNDOS_PITCH = 30;

export function Plataforma() {
  const t = useT();
  const { analisis } = useProyecto();
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      <IdeasDeNombre />
      {analisis.voz.plataforma.map((x) => (
        <TextoEditable key={x.clave} texto={x} nombre={t(`verbal.clave.${x.clave}`)} className={x.clave === 'posicionamiento' || x.clave === 'pitch' ? 'md:col-span-2' : ''}
          extra={x.clave === 'pitch' ? (s) => <Duracion texto={s} /> : undefined} />
      ))}
    </ul>
  );
}

function Duracion({ texto }: { texto: string }) {
  const t = useT();
  const segundos = segundosDePitch(texto);
  return (
    <div className="mt-2" aria-live="polite">
      <p className="text-texto-suave">{t('verbal.duracion', { segundos })}</p>
      {segundos > SEGUNDOS_PITCH + 5 && <div className="mt-2"><Aviso tipo="aviso">{t('verbal.duracionLarga')}</Aviso></div>}
    </div>
  );
}

export function Esloganes() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const elegir = useApp((s) => s.elegirEslogan);
  const nombreGrupo = useId();
  const elegido = Math.min(proyecto.esloganElegido ?? 0, analisis.voz.esloganes.length - 1);
  return (
    <fieldset>
      <legend className="font-medium">{t('verbal.esloganes.grupo')}</legend>
      <ul className="mt-2 grid gap-3 md:grid-cols-2">
        {analisis.voz.esloganes.map((x, i) => {
          const nombre = t('verbal.clave.eslogan', { n: i + 1 });
          return (
            <TextoEditable key={x.clave} texto={x} nombre={nombre} mostrarTexto={false} className={i === elegido ? 'ring-2 ring-acento' : ''}
              encabezado={(
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="radio" name={nombreGrupo} checked={i === elegido} onChange={() => elegir(proyecto.id, i)} className="h-5 w-5 accent-acento" />
                  <span lang="es" className="text-xl font-semibold">{x.texto}</span>
                </label>
              )} />
          );
        })}
      </ul>
    </fieldset>
  );
}

export function Muestras() {
  const t = useT();
  const { analisis } = useProyecto();
  const { muestras, saludoPropio } = analisis.voz;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {muestras.map((x) => (
        <TextoEditable key={x.clave} texto={x} nombre={t(`verbal.clave.${x.clave}`)}
          extra={x.clave === 'bio' ? (s) => <Caracteres texto={s} /> : undefined} />
      ))}
      {saludoPropio && (
        <li className="rounded-xl border border-dashed border-borde-fuerte p-4 sm:p-5">
          <h3 className="text-lg font-semibold">{t('verbal.muestras.saludoPropio')}</h3>
          <p lang="es" className="mt-2 whitespace-pre-line text-lg">{saludoPropio}</p>
        </li>
      )}
    </ul>
  );
}

function Caracteres({ texto }: { texto: string }) {
  const t = useT();
  const n = [...texto].length;
  return (
    <div className="mt-2" aria-live="polite">
      <p className={n > MAX_BIO ? 'font-semibold' : 'text-texto-suave'}>{t('verbal.caracteres', { n })}</p>
      {n > MAX_BIO && <div className="mt-2"><Aviso tipo="error">{t('verbal.caracteresExcede')}</Aviso></div>}
    </div>
  );
}
