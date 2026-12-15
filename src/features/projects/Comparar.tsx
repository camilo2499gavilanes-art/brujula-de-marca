// Comparar 2 o 3 marcas lado a lado, con los mismos datos del kit. Ruta: /comparar?ids=a,b,c
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useT } from '../../app/contexto';
import { useApp } from '../../store/store';
import { arquetipoPorId, DIMENSIONES_DEF, nichoPorId } from '../../data';
import { deltaEOK } from '../../engine/colorUtil';
import { useCalibrado } from '../../store/useAnalisis';
import { Aviso, BotonLink, Muestra, Subtitulo, Tarjeta, Titulo } from '../../ui/componentes';
import { pesoTitulo, pilaFuente, useFuentesPar } from '../typography/cargarFuentes';
import { datosComparacion, normalizar, type DatosComparacion } from './biblioteca';
import { RadarComparado, ESTILOS_SERIE } from './RadarComparado';
import type { Arquetipo } from '../../types';

const COLUMNAS: Record<number, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' };

export function Comparar() {
  const t = useT();
  const [params] = useSearchParams();
  const proyectos = useApp((s) => s.proyectos);
  const mostrarPasion = useApp((s) => s.ajustes.mostrarPasion);
  const cal = useCalibrado();
  const clave = params.get('ids') ?? '';
  const datos = useMemo(() => {
    const ids = [...new Set(clave.split(',').filter(Boolean))].filter((id) => proyectos[id]).slice(0, 3);
    return ids.map((id) => datosComparacion(proyectos[id], cal));
  }, [clave, proyectos, cal]);

  if (datos.length < 2) {
    return (
      <div className="max-w-3xl space-y-4">
        <Titulo>{t('comparar.titulo')}</Titulo>
        <p>{t('comparar.faltan')}</p>
        <BotonLink to="/">{t('comparar.volver')}</BotonLink>
      </div>
    );
  }

  const nombreDe = (d: DatosComparacion) => (d.nombre || t('inicio.sinNombre')) + (d.etiqueta ? ` · ${d.etiqueta}` : '');
  const dims = DIMENSIONES_DEF.filter((d) => d.id !== 'pasion' || mostrarPasion);
  const columnas = `grid gap-4 ${COLUMNAS[datos.length]}`;
  const parecidos: { a: DatosComparacion; b: DatosComparacion; mismoSector: boolean }[] = [];
  // Como en la biblioteca, dos direcciones de una misma marca (mismo nombre) no cuentan como parecido.
  for (let i = 0; i < datos.length; i++) for (let j = i + 1; j < datos.length; j++) {
    if (normalizar(datos[i].nombre) === normalizar(datos[j].nombre)) continue;
    if (deltaEOK(datos[i].colores[0].hex, datos[j].colores[0].hex) < cal.v['color.parecido']) parecidos.push({ a: datos[i], b: datos[j], mismoSector: datos[i].nicho === datos[j].nicho });
  }

  return (
    <div className="space-y-10">
      <section className="max-w-3xl">
        <Titulo>{t('comparar.titulo')}</Titulo>
        <p className="mt-3 text-lg">{t('comparar.intro')}</p>
        <BotonLink to="/" className="mt-4">{t('comparar.volver')}</BotonLink>
      </section>

      {parecidos.length > 0 && (
        <Aviso tipo="aviso">
          {parecidos.map(({ a, b, mismoSector }) => (
            <p key={`${a.id}-${b.id}`}>
              {t('comparar.parecido', { a: nombreDe(a), b: nombreDe(b), hexA: a.colores[0].hex, hexB: b.colores[0].hex })}
              {mismoSector && ` ${t('comparar.mismoSector')}`}
            </p>
          ))}
        </Aviso>
      )}

      <section aria-labelledby="cmp-personalidad" className="space-y-4">
        <Subtitulo id="cmp-personalidad">{t('comparar.personalidad')}</Subtitulo>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="px-10 py-6 sm:px-14">
            <RadarComparado
              ejes={dims.map((d) => ({ id: d.id, nombre: d.nombre }))}
              series={datos.map((d) => ({ nombre: nombreDe(d), valores: Object.fromEntries(d.dimensiones.map((x) => [x.id, x.valor])) }))}
              etiqueta={t('comparar.radar', { nombres: datos.map(nombreDe).join(', ') })}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-borde-fuerte">
                  <th scope="col" className="py-2 pr-3">{t('comparar.dimension')}</th>
                  {datos.map((d, i) => (
                    <th key={d.id} scope="col" className="px-3 py-2">
                      <span className="inline-flex items-center gap-2"><MuestraLinea i={i} />{nombreDe(d)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dims.map((dim) => (
                  <tr key={dim.id} className="border-b border-borde-suave">
                    <th scope="row" className="py-2 pr-3 font-medium">{dim.nombre}</th>
                    {datos.map((d) => <td key={d.id} className="px-3 py-2 tabular-nums">{Math.round(d.dimensiones.find((x) => x.id === dim.id)?.valor ?? 50)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="cmp-marcas" className="space-y-4">
        <Subtitulo id="cmp-marcas" className="sr-only">{t('comparar.titulo')}</Subtitulo>
        <ul className={columnas}>
          {datos.map((d, i) => <ColumnaMarca key={d.id} d={d} i={i} nombre={nombreDe(d)} />)}
        </ul>
      </section>
    </div>
  );
}

function MuestraLinea({ i }: { i: number }) {
  const e = ESTILOS_SERIE[i];
  return (
    <svg width="32" height="12" viewBox="0 0 32 12" aria-hidden="true" className="shrink-0">
      <line x1="2" y1="6" x2="30" y2="6" stroke={e.color} strokeWidth="2.5" strokeDasharray={e.guiones} strokeLinecap="round" />
    </svg>
  );
}

function ColumnaMarca({ d, i, nombre }: { d: DatosComparacion; i: number; nombre: string }) {
  const t = useT();
  const estadoFuentes = useFuentesPar(d.par);
  const arq = (a: Arquetipo | null) => (a ? arquetipoPorId.get(a)?.nombre ?? a : t('comparar.sinArquetipo'));
  const titulo = 'text-base font-semibold uppercase tracking-wide text-texto-suave';
  return (
    <Tarjeta as="li" className="flex flex-col gap-5">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold leading-snug"><MuestraLinea i={i} />{nombre}</h2>
        <p className="text-texto-suave">{nichoPorId.get(d.nicho)?.nombreCorto ?? d.nicho} · {t('comparar.avance', { ...d.avance })}</p>
        <p className="mt-1 font-medium">{t('comparar.solidez', { n: d.solidez.cumplidos, total: d.solidez.total })}</p>
      </div>

      <div>
        <h3 className={titulo}>{t('comparar.arquetipos')}</h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-texto-suave">{t('comparar.principal')}</dt><dd className="font-medium">{arq(d.arquetipos.principal)}</dd>
          <dt className="text-texto-suave">{t('comparar.secundario')}</dt><dd className="font-medium">{arq(d.arquetipos.secundario)}</dd>
        </dl>
      </div>

      <div>
        <h3 className={titulo}>{t('comparar.colores')}</h3>
        <ul className="mt-2 space-y-2">
          {d.colores.map((c) => (
            <li key={c.rol}>
              <span className="block text-texto-suave">{t(`color.rol.${c.rol}`)}</span>
              <Muestra hex={c.hex} />
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className={titulo}>{t('comparar.letras')}</h3>
        <p className="mt-2 text-2xl leading-tight" style={estadoFuentes === 'lista' ? { fontFamily: pilaFuente(d.par.titulos), fontWeight: pesoTitulo(d.par.titulos) } : undefined}>{d.par.titulos}</p>
        <p className="text-texto-suave">{t('comparar.titulos')}</p>
        <p className="mt-2" style={estadoFuentes === 'lista' ? { fontFamily: pilaFuente(d.par.texto) } : undefined}>{d.par.texto}</p>
        <p className="text-texto-suave">{t('comparar.texto')}</p>
      </div>

      <div>
        <h3 className={titulo}>{t('comparar.voz')}</h3>
        <p className="mt-2 text-texto-suave">{t('comparar.eslogan')}</p>
        <p className="text-lg font-medium">{d.eslogan ? `«${d.eslogan}»` : t('comparar.pendiente')}</p>
        <p className="mt-2 text-texto-suave">{t('comparar.rasgos')}</p>
        <ul className="list-disc pl-5">{d.rasgos.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>

      <BotonLink to={`/p/${d.id}/kit`} className="mt-auto self-start" aria-label={t('comparar.abrirKitNombre', { nombre })}>{t('comparar.abrirKit')}</BotonLink>
    </Tarjeta>
  );
}
