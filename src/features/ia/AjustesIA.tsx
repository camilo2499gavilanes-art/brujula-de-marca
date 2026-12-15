// Sección «Textos con IA» de Ajustes: encender, elegir cómo se piden, la clave (solo en este navegador) y el modelo.
import { useId, useState } from 'react';
import { useT } from '../../app/contexto';
import { MODELOS } from '../../engine/ia';
import { iaDe, useApp, type AjustesIA as Config } from '../../store/store';
import { Aviso, Boton } from '../../ui/componentes';
import { borrarClave, finDeClave, guardarClave, useClave } from './clave';

const RADIO = 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-borde-fuerte bg-superficie px-4 py-2 has-checked:border-acento has-checked:bg-acento-suave';

export function AjustesIA({ avisar }: { avisar: (mensaje: string) => void }) {
  const t = useT();
  const ajustes = useApp((s) => s.ajustes);
  const cambiar = useApp((s) => s.cambiarAjustes);
  const ia = iaDe(ajustes);
  const guardar = (c: Partial<Config>) => { cambiar({ ia: { ...ia, ...c } }); avisar(t('ajustes.guardado')); };
  const clave = useClave();
  const [nueva, setNueva] = useState('');
  const [error, setError] = useState<'' | 'vacia' | 'guardar'>('');
  const id = useId();

  function guardarLaClave() {
    if (!nueva.trim()) { setError('vacia'); return; }
    if (!guardarClave(nueva)) { setError('guardar'); return; }
    setError('');
    setNueva('');
    avisar(t('ajustes.iaClaveLista'));
  }

  return (
    <section aria-labelledby={`${id}-titulo`} data-ajustes-ia>
      <h2 id={`${id}-titulo`} className="text-lg font-semibold">{t('ajustes.ia')}</h2>
      <p className="mt-1 text-texto-suave">{t('ajustes.iaDesc')}</p>
      <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--acento)]" checked={ia.activa} onChange={(e) => guardar({ activa: e.target.checked })}
          aria-describedby={`${id}-activa`} />
        <span><span className="font-semibold">{t('ajustes.iaActiva')}</span><br /><span id={`${id}-activa`} className="text-texto-suave">{t('ajustes.iaActivaDesc')}</span></span>
      </label>

      {ia.activa && (
        <div className="mt-4 space-y-5 border-l-4 border-borde-suave pl-4">
          <fieldset>
            <legend className="font-semibold">{t('ajustes.iaModo')}</legend>
            <div className="mt-2 grid gap-2">
              {([['clave', 'ajustes.iaModoClave', 'ajustes.iaModoClaveDesc'], ['copiar', 'ajustes.iaModoCopiar', 'ajustes.iaModoCopiarDesc']] as const).map(([v, k, d]) => (
                <label key={v} className={RADIO}>
                  <input type="radio" name="ia-modo" className="mt-1 h-5 w-5 accent-[var(--acento)]" checked={ia.modo === v} onChange={() => guardar({ modo: v })} />
                  <span><span className="font-medium">{t(k)}</span><br /><span className="text-texto-suave">{t(d)}</span></span>
                </label>
              ))}
            </div>
          </fieldset>

          {ia.modo === 'clave' && (
            <>
              <div>
                <label htmlFor={`${id}-clave`} className="block font-semibold">{t('ajustes.iaClave')}</label>
                <p id={`${id}-clave-desc`} className="text-texto-suave">{t('ajustes.iaClaveDesc')}</p>
                {clave ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <p data-clave-guardada>{t('ajustes.iaClaveGuardada', { fin: finDeClave(clave) })}</p>
                    <Boton variante="fantasma" onClick={() => { borrarClave(); avisar(t('ajustes.iaClaveBorrada')); }}>{t('ajustes.iaClaveBorrar')}</Boton>
                  </div>
                ) : (
                  <>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input id={`${id}-clave`} type="password" autoComplete="off" spellCheck={false} value={nueva}
                        onChange={(e) => { setNueva(e.target.value); setError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') guardarLaClave(); }}
                        aria-describedby={`${id}-clave-desc${error ? ` ${id}-clave-error` : ''}`} aria-invalid={error ? true : undefined}
                        className="min-h-11 min-w-0 flex-1 rounded-lg border border-borde-fuerte bg-superficie px-3 font-mono" />
                      <Boton variante="primario" onClick={guardarLaClave}>{t('ajustes.iaClaveGuardar')}</Boton>
                    </div>
                    {error && (
                      <div className="mt-2">
                        <Aviso tipo="error" rol="alert" id={`${id}-clave-error`}>{t(error === 'vacia' ? 'ajustes.iaClaveVacia' : 'ajustes.iaClaveError')}</Aviso>
                      </div>
                    )}
                  </>
                )}
              </div>
              <fieldset>
                <legend className="font-semibold">{t('ajustes.iaModelo')}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MODELOS.map((m) => (
                    <label key={m.id} className={RADIO}>
                      <input type="radio" name="ia-modelo" className="mt-1 h-5 w-5 accent-[var(--acento)]" checked={ia.modelo === m.id} onChange={() => guardar({ modelo: m.id })} />
                      {m.nombre} ({t(m.respaldoAutomatico ? 'ajustes.iaRecomendado' : 'ajustes.iaEconomico')})
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-texto-suave">{t('ajustes.iaRespaldo')}</p>
              </fieldset>
            </>
          )}

          <div>
            <p className="font-semibold">{t('ajustes.iaPrivacidad')}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>{t('ia.envia')}</li>
              <li>{t('ia.autorizacion')}</li>
              <li>{t('ia.copiarPrivado')}</li>
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
