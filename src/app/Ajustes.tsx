import { useRef, useState } from 'react';
import { useT } from './contexto';
import { useApp, type Tema } from '../store/store';
import { leerLogo } from '../features/questionnaire/imagen';
import { Aviso, Boton, BotonLink, Titulo } from '../ui/componentes';
import { AjustesIA } from '../features/ia/AjustesIA';

export function Ajustes() {
  const t = useT();
  const ajustes = useApp((s) => s.ajustes);
  const calibrados = useApp((s) => Object.keys(s.calibracion.valores).length);
  const cambiar = useApp((s) => s.cambiarAjustes);
  const [mensaje, setMensaje] = useState('');
  const guardar = (c: Parameters<typeof cambiar>[0]) => { cambiar(c); setMensaje(t('ajustes.guardado')); };
  const [errorLogo, setErrorLogo] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);
  async function subirLogo(f: File | undefined) {
    if (!f) return;
    setErrorLogo(false);
    try { guardar({ logoConsultor: await leerLogo(f) }); } catch { setErrorLogo(true); }
    if (archivo.current) archivo.current.value = '';
  }
  const radio = 'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-borde-fuerte bg-superficie px-4 has-checked:border-acento has-checked:bg-acento-suave';

  return (
    <div className="max-w-2xl space-y-8">
      <Titulo>{t('ajustes.titulo')}</Titulo>
      <fieldset>
        <legend className="text-lg font-semibold">{t('ajustes.trato')}</legend>
        <p className="mt-1 text-texto-suave">{t('ajustes.tratoDesc')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['tu', 'usted'] as const).map((v) => (
            <label key={v} className={radio}>
              <input type="radio" name="trato" className="h-5 w-5 accent-[var(--acento)]" checked={ajustes.tratoPorDefecto === v} onChange={() => guardar({ tratoPorDefecto: v })} />
              {t(v === 'tu' ? 'configuracion.tratoTu' : 'configuracion.tratoUsted')}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-lg font-semibold">{t('ajustes.tema')}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {([['sistema', 'ajustes.temaSistema'], ['claro', 'ajustes.temaClaro'], ['oscuro', 'ajustes.temaOscuro']] as [Tema, string][]).map(([v, k]) => (
            <label key={v} className={radio}>
              <input type="radio" name="tema" className="h-5 w-5 accent-[var(--acento)]" checked={ajustes.tema === v} onChange={() => guardar({ tema: v })} />
              {t(k)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--acento)]" checked={ajustes.mostrarPasion} onChange={(e) => guardar({ mostrarPasion: e.target.checked })} aria-describedby="pasion-desc" />
          <span><span className="font-semibold">{t('ajustes.pasion')}</span><br /><span id="pasion-desc" className="text-texto-suave">{t('ajustes.pasionDesc')}</span></span>
        </label>
      </div>
      <div>
        <label htmlFor="consultor" className="block font-semibold">{t('ajustes.consultor')}</label>
        <p id="consultor-desc" className="text-texto-suave">{t('ajustes.consultorDesc')}</p>
        <input id="consultor" aria-describedby="consultor-desc" className="mt-2 min-h-11 w-full rounded-lg border border-borde-fuerte bg-superficie px-3"
          value={ajustes.consultor} onChange={(e) => guardar({ consultor: e.target.value })} />
      </div>
      <div>
        <p className="font-semibold" id="logo-titulo">{t('ajustes.logo')}</p>
        <p id="logo-desc" className="text-texto-suave">{t('ajustes.logoDesc')}</p>
        {ajustes.logoConsultor && (
          <img src={ajustes.logoConsultor} alt={t('ajustes.logoAlt')} className="mt-3 max-h-20 max-w-60 rounded-lg border border-borde-suave bg-white object-contain p-2" />
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-borde-fuerte bg-superficie px-4 font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--acento)] has-focus-visible:outline-solid">
            <input ref={archivo} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" aria-describedby="logo-desc"
              onChange={(e) => subirLogo(e.target.files?.[0])} />
            {t(ajustes.logoConsultor ? 'ajustes.logoCambiar' : 'ajustes.logoSubir')}
          </label>
          {ajustes.logoConsultor && <Boton variante="fantasma" onClick={() => guardar({ logoConsultor: undefined })}>{t('ajustes.logoQuitar')}</Boton>}
        </div>
        {errorLogo && <div className="mt-2"><Aviso tipo="error" rol="alert">{t('ajustes.logoError')}</Aviso></div>}
      </div>
      <div>
        <h2 className="text-lg font-semibold">{t('ajustes.calibracion')}</h2>
        <p className="mt-1 text-texto-suave">{t('ajustes.calibracionDesc')}</p>
        <p className="mt-1">{calibrados ? t('calibracion.estado', { n: calibrados }) : t('calibracion.sinCambios')}</p>
        <BotonLink to="/calibracion" className="mt-3">{t('ajustes.calibracionAbrir')}</BotonLink>
      </div>
      <AjustesIA avisar={setMensaje} />
      <p role="status" className="min-h-6 text-exito">{mensaje}</p>
    </div>
  );
}
