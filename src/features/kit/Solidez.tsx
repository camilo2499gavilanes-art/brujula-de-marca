// Índice de solidez: los nueve ideales de Wheeler con su estado, su razón y el enlace a lo que falta.
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { KIT } from '../../data';
import { idsSupuestos } from '../../engine/defaults';
import { IconoAlerta, IconoCheck, IconoInfo } from '../../ui/Iconos';
import type { EstadoIdeal } from '../../types';
import { Origen } from '../diagnosis/Origen';

const ESTILO: Record<EstadoIdeal, { Icono: typeof IconoCheck; clase: string }> = {
  cumplido: { Icono: IconoCheck, clase: 'text-exito' },
  en_camino: { Icono: IconoInfo, clase: 'text-acento' },
  pendiente: { Icono: IconoAlerta, clase: 'text-aviso' },
};

export function EstadoIdealInsignia({ estado }: { estado: EstadoIdeal }) {
  const t = useT();
  const { Icono, clase } = ESTILO[estado];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-borde-fuerte bg-superficie px-3 py-1 font-medium">
      <Icono className={clase} /> {t(`kit.solidez.estado.${estado}`)}
    </span>
  );
}

export function Solidez() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const s = analisis.kit.solidez;
  const supuestas = idsSupuestos(analisis.efectivas);
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-4xl font-bold tabular-nums">{t('kit.solidez.total', { cumplidos: s.cumplidos, total: s.total })}</span>
        <span className="text-lg">{t('kit.solidez.idealesCumplidos')}</span>
        {s.enCamino > 0 && <span className="text-texto-suave">· {t('kit.solidez.enCamino', { n: s.enCamino })}</span>}
      </p>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {s.ideales.map((i) => {
          const rutas = [...new Set(i.partes.filter((p) => !p.hecha && p.ruta).map((p) => p.ruta!))];
          return (
            <li key={i.id} className="rounded-xl border border-borde-suave bg-superficie p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{i.nombre}</h3>
                <EstadoIdealInsignia estado={i.estado} />
              </div>
              <p className="mt-1 text-texto-suave">{i.idea}</p>
              <p className="mt-2">{i.razon.texto}</p>
              {i.estado !== 'cumplido' && i.razon.preguntas.length > 0 && <Origen preguntas={i.razon.preguntas} supuestas={supuestas} volver="kit" />}
              {rutas.map((r) => <p key={r} className="mt-1"><Link to={`/p/${proyecto.id}/${r}`} className="inline-block py-2">{t(`kit.solidez.ir.${r}`)}</Link></p>)}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-texto-suave">
        {t('kit.solidez.fuente')} <a href={KIT.fuenteIdeales.url} target="_blank" rel="noopener noreferrer">{KIT.fuenteIdeales.texto}</a>
      </p>
    </div>
  );
}
