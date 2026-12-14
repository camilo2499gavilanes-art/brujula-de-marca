// Pantalla de diagnóstico: personalidad (radar), personaje de fondo, prisma, tensiones y pendientes.
// Todo se recalcula en vivo y cada resultado dice de qué respuestas sale.
import { useProyecto, useT, useTrato } from '../../app/contexto';
import { ARQUETIPOS_DEF, arquetipoPorId, DIMENSIONES_DEF } from '../../data';
import { nivelDimension, razonArquetipo, razonDimension } from '../../engine/explain';
import { idsSupuestos } from '../../engine/defaults';
import { DIMENSIONES } from '../../engine/personality';
import { useApp } from '../../store/store';
import { Aviso, Barra, BotonLink, Subtitulo, Tarjeta, Titulo } from '../../ui/componentes';
import { Contradicciones } from './Contradicciones';
import { Origen } from './Origen';
import { Pendientes } from './Pendientes';
import { Prisma } from './Prisma';
import { Radar } from './Radar';
import type { Arquetipo } from '../../types';

export function Diagnostico() {
  const t = useT();
  const trato = useTrato();
  const { proyecto, analisis } = useProyecto();
  const mostrarPasion = useApp((s) => s.ajustes.mostrarPasion);
  const per = analisis.personalidad;
  const supuestas = idsSupuestos(analisis.efectivas);
  const dims = DIMENSIONES.filter((d) => d !== 'pasion' || mostrarPasion);
  const nombres = Object.fromEntries(DIMENSIONES_DEF.map((d) => [d.id, d.nombre]));
  const resumenRadar = dims.map((d) => `${nombres[d]} ${Math.round(per.dimensiones[d])}`).join(', ');

  if (!per.hayDatos) {
    return (
      <div className="max-w-2xl">
        <Titulo>{t('diagnostico.titulo')}</Titulo>
        <p className="mt-4">{t('diagnostico.sinDatos')}</p>
        <BotonLink to={`/p/${proyecto.id}/preguntas`} variante="primario" className="mt-6">{t('diagnostico.irPreguntas')}</BotonLink>
      </div>
    );
  }

  const ordenArquetipos = [...ARQUETIPOS_DEF].sort((a, b) => per.arquetipos[b.id] - per.arquetipos[a.id]);
  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <Titulo>{t('diagnostico.titulo')}</Titulo>
        <p className="mt-3 text-lg">{t('diagnostico.intro')}</p>
      </header>

      {analisis.contradicciones.length > 0 && (
        <section aria-labelledby="t-tensiones">
          <Subtitulo id="t-tensiones">{t('diagnostico.contradiccionesTitulo')}</Subtitulo>
          <div className="mt-4"><Contradicciones /></div>
        </section>
      )}

      <section aria-labelledby="t-personalidad">
        <Subtitulo id="t-personalidad">{t('diagnostico.personalidadTitulo')}</Subtitulo>
        <p className="mt-1 text-texto-suave">{t('diagnostico.personalidadDesc')}</p>
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,26rem)_1fr]">
          <div className="px-10 py-6 sm:px-14 lg:sticky lg:top-4"><Radar valores={dims.map((d) => ({ id: d, valor: per.dimensiones[d] }))} nombres={nombres} etiqueta={t('diagnostico.radar', { resumen: resumenRadar })} /></div>
          <ul className="space-y-4">
            {dims.map((d) => {
              const def = DIMENSIONES_DEF.find((x) => x.id === d)!;
              const puntaje = per.dimensiones[d];
              const razon = razonDimension(d, puntaje, per.aportesDimension[d], trato);
              return (
                <Tarjeta key={d} as="li">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{def.nombre}</h3>
                    <p className="tabular-nums"><strong>{t('diagnostico.valor', { valor: Math.round(puntaje) })}</strong> · {t(`diagnostico.niveles.${nivelDimension(puntaje)}`)}</p>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-superficie-2" aria-hidden="true">
                    <div className="h-full rounded-full bg-acento" style={{ width: `${Math.max(2, Math.min(100, puntaje))}%` }} />
                  </div>
                  <p className="mt-2 text-texto-suave">{def.descripcion}</p>
                  {def.nota && <div className="mt-2"><Aviso>{def.nota}</Aviso></div>}
                  <p className="mt-2">{razon.texto}</p>
                  <Origen preguntas={razon.preguntas} supuestas={supuestas} />
                </Tarjeta>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="t-arquetipo">
        <Subtitulo id="t-arquetipo">{t('diagnostico.arquetipoTitulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('diagnostico.arquetipoDesc')}</p>
        {!per.principal ? (
          <div className="mt-4"><Aviso>{t('diagnostico.sinArquetipo')}</Aviso></div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {([['principal', per.principal], ['secundario', per.secundario]] as [string, Arquetipo | null][]).filter(([, a]) => a).map(([rol, a]) => {
              const def = arquetipoPorId.get(a!)!;
              const razon = razonArquetipo(a!, per.aportesArquetipo[a!], trato);
              return (
                <Tarjeta key={rol} as="article" className={rol === 'principal' ? 'border-2 border-acento' : ''}>
                  <p className="font-semibold uppercase tracking-wide text-texto-suave">{t(`diagnostico.${rol}`)}</p>
                  <h3 className="mt-1 text-2xl font-bold">{def.nombre}</h3>
                  <p className="mt-1 font-medium">{t(`diagnostico.motivacion.${def.motivacion}`)}</p>
                  <p className="mt-3">{def.enPalabrasSimples}</p>
                  <blockquote className="mt-3 border-l-4 border-borde-fuerte pl-3 italic">«{def.frase}»</blockquote>
                  {razon.texto && <p className="mt-3">{razon.texto}</p>}
                  <Origen preguntas={razon.preguntas.length ? razon.preguntas : ['E4']} supuestas={supuestas} />
                </Tarjeta>
              );
            })}
          </div>
        )}
        <details className="mt-6">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-acento underline underline-offset-2">{t('diagnostico.otrosArquetipos')}</summary>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ordenArquetipos.map((a) => (
              <li key={a.id}><Barra valor={per.arquetipos[a.id]} etiqueta={a.nombre} /></li>
            ))}
          </ul>
        </details>
      </section>

      <section aria-labelledby="t-prisma">
        <Subtitulo id="t-prisma">{t('diagnostico.prismaTitulo')}</Subtitulo>
        <p className="mt-1 max-w-3xl text-texto-suave">{t('diagnostico.prismaDesc')}</p>
        <div className="mt-6"><Prisma /></div>
      </section>

      {analisis.contradicciones.length === 0 && (
        <section aria-labelledby="t-tensiones">
          <Subtitulo id="t-tensiones">{t('diagnostico.contradiccionesTitulo')}</Subtitulo>
          <div className="mt-4"><Contradicciones /></div>
        </section>
      )}

      <section aria-labelledby="t-pendientes">
        <Subtitulo id="t-pendientes">{t('diagnostico.pendientesTitulo')}</Subtitulo>
        <div className="mt-4"><Pendientes /></div>
      </section>

      <Aviso>{t('diagnostico.siguientePaso')}</Aviso>
      <div className="flex flex-wrap gap-3">
        <BotonLink to={`/p/${proyecto.id}/color`} variante="primario">{t('diagnostico.irColor')}</BotonLink>
        <BotonLink to={`/p/${proyecto.id}/exportar`}>{t('pasos.exportar')}</BotonLink>
      </div>
    </div>
  );
}
