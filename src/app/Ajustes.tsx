import { useState } from 'react';
import { useT } from './contexto';
import { useApp, type Tema } from '../store/store';
import { Titulo } from '../ui/componentes';

export function Ajustes() {
  const t = useT();
  const ajustes = useApp((s) => s.ajustes);
  const cambiar = useApp((s) => s.cambiarAjustes);
  const [mensaje, setMensaje] = useState('');
  const guardar = (c: Parameters<typeof cambiar>[0]) => { cambiar(c); setMensaje(t('ajustes.guardado')); };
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
      <p role="status" className="min-h-6 text-exito">{mensaje}</p>
    </div>
  );
}
