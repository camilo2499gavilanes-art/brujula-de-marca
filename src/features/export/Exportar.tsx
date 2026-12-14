import { useProyecto, useT } from '../../app/contexto';
import { lista } from '../../i18n';
import { Boton, Subtitulo, Tarjeta, Titulo } from '../../ui/componentes';
import { IconoDescargar } from '../../ui/Iconos';
import { descargarProyecto } from './descargar';

export function Exportar() {
  const t = useT();
  const { proyecto } = useProyecto();
  return (
    <div className="max-w-3xl space-y-8">
      <Titulo>{t('exportar.titulo')}</Titulo>
      <Tarjeta as="section">
        <Subtitulo>{t('exportar.jsonTitulo')}</Subtitulo>
        <p className="mt-2">{t('exportar.jsonDesc')}</p>
        <Boton variante="primario" className="mt-4" onClick={() => descargarProyecto(proyecto)}><IconoDescargar /> {t('exportar.jsonBoton')}</Boton>
      </Tarjeta>
      <section>
        <Subtitulo>{t('exportar.fase2Titulo')}</Subtitulo>
        <ul className="mt-3 list-disc space-y-1 pl-5">{lista('exportar.entregables').map((e) => <li key={e}>{e}</li>)}</ul>
      </section>
    </div>
  );
}
