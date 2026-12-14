// Perfil de voz: trato, los cuatro ejes de NN/g, tres rasgos con su límite, «Así sí / Así no» y vocabulario.
import { useProyecto, useT } from '../../app/contexto';
import { idsSupuestos } from '../../engine/defaults';
import { Tarjeta } from '../../ui/componentes';
import { IconoCheck, IconoError } from '../../ui/Iconos';
import type { PerfilVoz } from '../../types';
import { Razones } from '../color-lab/Propuestas';
import { Origen } from '../diagnosis/Origen';

type Eje = keyof PerfilVoz['ejes'];
const EJES: Eje[] = ['humor', 'formalidad', 'respeto', 'entusiasmo'];

export function PerfilDeVoz() {
  const t = useT();
  const { analisis } = useProyecto();
  const v = analisis.voz;
  const supuestas = idsSupuestos(analisis.efectivas);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta>
          <h3 className="text-lg font-semibold">{t('voz.tratoTitulo')}</h3>
          <p className="mt-1 text-2xl font-semibold">{t(`voz.trato.${v.perfil.trato}`)}</p>
          <Razones razones={v.razonesPerfil.slice(0, 1)} supuestas={supuestas} volver="tipografia" />
        </Tarjeta>
        <Tarjeta>
          <h3 className="text-lg font-semibold">{t('voz.tonoTitulo')}</h3>
          <ul className="mt-2 space-y-3">
            {EJES.map((e) => <EjeVoz key={e} eje={e} valor={v.perfil.ejes[e]} />)}
          </ul>
          <Razones razones={v.razonesPerfil.slice(1)} supuestas={supuestas} volver="tipografia" />
        </Tarjeta>
      </div>

      <section aria-labelledby="t-rasgos">
        <h3 id="t-rasgos" className="text-lg font-semibold">{t('voz.rasgosTitulo')}</h3>
        <ol className="mt-2 grid gap-3 md:grid-cols-3">
          {v.rasgos.map((r) => (
            <Tarjeta as="li" key={r.id}>
              <p className="text-lg font-semibold">{r.texto}</p>
              <p className="mt-1 text-texto-suave">{r.razones[0]?.texto}</p>
              <Origen preguntas={[...new Set(r.razones.flatMap((x) => x.preguntas))]} supuestas={supuestas} volver="tipografia" />
            </Tarjeta>
          ))}
        </ol>
      </section>

      <section aria-labelledby="t-asi">
        <h3 id="t-asi" className="text-lg font-semibold">{t('voz.ejemplosTitulo')}</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left align-top">
            <thead>
              <tr className="border-b border-borde-fuerte">
                <th scope="col" className="py-2 pr-4">{t('voz.situacion')}</th>
                <th scope="col" className="py-2 pr-4"><span className="inline-flex items-center gap-1"><IconoCheck className="text-exito" />{t('voz.asiSi')}</span></th>
                <th scope="col" className="py-2"><span className="inline-flex items-center gap-1"><IconoError className="text-error" />{t('voz.asiNo')}</span></th>
              </tr>
            </thead>
            <tbody>
              {v.ejemplos.map((e) => (
                <tr key={e.eje} className="border-b border-borde-suave align-top">
                  <th scope="row" className="py-3 pr-4 font-medium">
                    {e.situacion}
                    <span className="mt-1 block font-normal text-texto-suave">{e.razones[0].texto}</span>
                  </th>
                  <td lang="es" className="py-3 pr-4">«{e.si}»</td>
                  <td lang="es" className="py-3 text-texto-suave">«{e.no}»</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Origen preguntas={['G2']} supuestas={supuestas} volver="tipografia" />
      </section>

      <section aria-labelledby="t-vocabulario">
        <h3 id="t-vocabulario" className="text-lg font-semibold">{t('voz.vocabularioTitulo')}</h3>
        <div className="mt-2 grid gap-4 md:grid-cols-2">
          <ListaPalabras titulo={t('voz.palabrasSi')} palabras={v.perfil.palabrasSi} si />
          <ListaPalabras titulo={t('voz.palabrasNo')} palabras={v.perfil.palabrasNo} />
        </div>
        <Origen preguntas={['E3', 'G4']} supuestas={supuestas} volver="tipografia" />
      </section>
    </div>
  );
}

function EjeVoz({ eje, valor }: { eje: Eje; valor: number }) {
  const t = useT();
  const nombre = t(`voz.eje.${eje}.nombre`);
  return (
    <li>
      <p className="flex justify-between gap-2">
        <span className="font-medium">{nombre}</span>
        <span className="tabular-nums">{t('voz.valorDe7', { valor })}</span>
      </p>
      <div className="mt-1 flex items-center gap-2 text-texto-suave">
        <span className="w-24 shrink-0 text-right">{t(`voz.eje.${eje}.izquierda`)}</span>
        <span className="flex flex-1 gap-1" aria-hidden="true">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <span key={n} className={`h-3 flex-1 rounded-sm border border-borde-fuerte ${n === valor ? 'bg-acento' : 'bg-superficie-2'}`} />
          ))}
        </span>
        <span className="w-24 shrink-0">{t(`voz.eje.${eje}.derecha`)}</span>
      </div>
    </li>
  );
}

function ListaPalabras({ titulo, palabras, si = false }: { titulo: string; palabras: string[]; si?: boolean }) {
  const t = useT();
  const Icono = si ? IconoCheck : IconoError;
  return (
    <div>
      <p className="inline-flex items-center gap-1 font-medium"><Icono className={si ? 'text-exito' : 'text-error'} />{titulo}</p>
      {palabras.length ? (
        <ul className="mt-1 flex flex-wrap gap-2">
          {palabras.map((p) => <li key={p} className="rounded-full border border-borde-fuerte px-3 py-1">{p}</li>)}
        </ul>
      ) : <p className="mt-1 text-texto-suave">{t('voz.sinPalabras')}</p>}
    </div>
  );
}
