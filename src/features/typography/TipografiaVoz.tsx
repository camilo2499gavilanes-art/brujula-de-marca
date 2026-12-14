// Pantalla 6 del brief: tres pares tipográficos con vista previa, perfil de voz, plataforma verbal y textos de ejemplo.
import { useProyecto, useT } from '../../app/contexto';
import { Aviso, BotonLink, Subtitulo, Titulo } from '../../ui/componentes';
import { Escala, Pares, Reglas } from './Pares';
import { Esloganes, Muestras, Plataforma } from './Verbal';
import { PerfilDeVoz } from './Voz';

export function TipografiaVoz() {
  const t = useT();
  const { analisis } = useProyecto();
  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <Titulo>{t('tipografia.titulo')}</Titulo>
        <p className="mt-3 text-lg">{t('tipografia.intro')}</p>
        {!analisis.personalidad.hayDatos && <div className="mt-4"><Aviso>{t('color.lab.pocosDatos')}</Aviso></div>}
      </header>

      <section aria-labelledby="t-pares">
        <Subtitulo id="t-pares">{t('tipografia.pares.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('tipografia.pares.intro')}</p>
        <div className="mt-4"><Pares /></div>
      </section>

      <section aria-labelledby="t-escala">
        <Subtitulo id="t-escala">{t('tipografia.escala.titulo')}</Subtitulo>
        <div className="mt-2"><Escala /></div>
      </section>

      <section aria-labelledby="t-reglas">
        <Subtitulo id="t-reglas">{t('tipografia.reglas.titulo')}</Subtitulo>
        <div className="mt-2"><Reglas /></div>
      </section>

      <section aria-labelledby="t-voz">
        <Subtitulo id="t-voz">{t('voz.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('voz.intro')}</p>
        <div className="mt-4"><PerfilDeVoz /></div>
      </section>

      <section aria-labelledby="t-verbal">
        <Subtitulo id="t-verbal">{t('verbal.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('verbal.intro')}</p>
        <div className="mt-4"><Plataforma /></div>
      </section>

      <section aria-labelledby="t-esloganes">
        <Subtitulo id="t-esloganes">{t('verbal.esloganes.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('verbal.esloganes.intro')}</p>
        <div className="mt-4"><Esloganes /></div>
      </section>

      <section aria-labelledby="t-muestras">
        <Subtitulo id="t-muestras">{t('verbal.muestras.titulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('verbal.muestras.intro')}</p>
        <div className="mt-4"><Muestras /></div>
      </section>

      <nav className="flex flex-wrap gap-3 border-t border-borde-suave pt-6" aria-label={t('pasos.navegacion')}>
        <BotonLink to="../color">{t('verbal.anterior')}</BotonLink>
        <BotonLink to="../kit" variante="primario">{t('verbal.siguiente')}</BotonLink>
      </nav>
    </div>
  );
}
