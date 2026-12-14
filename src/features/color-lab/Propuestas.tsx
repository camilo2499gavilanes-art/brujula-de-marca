// Las cuatro tarjetas de propuesta: colores con nombre y HEX, barra de proporción, razones y acciones.
import { useProyecto, useT } from '../../app/contexto';
import { paletaPorId } from '../../data';
import { idsSupuestos } from '../../engine/defaults';
import { useApp } from '../../store/store';
import { Aviso, Boton, Muestra, Tarjeta } from '../../ui/componentes';
import type { PropuestaApp, Razon, Rol } from '../../types';
import { Origen } from '../diagnosis/Origen';

export const ROLES: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];

/** La propuesta que se muestra en detalle: la elegida o, si no hay, la recomendada. */
export function propuestaActiva(propuestas: PropuestaApp[], elegida?: string): PropuestaApp {
  return propuestas.find((p) => p.estrategia === elegida) ?? propuestas.find((p) => p.recomendada) ?? propuestas[0];
}

/** Razones en lista y, al final, un solo enlace a las preguntas de todas ellas. */
export function Razones({ razones, supuestas }: { razones: Razon[]; supuestas: string[] }) {
  const preguntas = [...new Set(razones.flatMap((r) => r.preguntas))];
  return (
    <div className="mt-3">
      <ul className="list-disc space-y-1 pl-5">{razones.map((r) => <li key={r.texto}>{r.texto}</li>)}</ul>
      <Origen preguntas={preguntas} supuestas={supuestas} volver="color" />
    </div>
  );
}

export function BarraProporcion({ p }: { p: PropuestaApp }) {
  const t = useT();
  const partes = (['neutro_claro', 'principal', 'acento', 'secundario', 'neutro_oscuro'] as Rol[]).filter((r) => p.proporciones[r] > 0);
  return (
    <div>
      <div className="flex h-8 overflow-hidden rounded-md border border-borde-fuerte" aria-hidden="true">
        {partes.map((r) => <div key={r} style={{ width: `${p.proporciones[r]}%`, backgroundColor: p.colores[r] }} />)}
      </div>
      <p className="mt-1 text-texto-suave">
        {partes.map((r) => t('color.lab.parteProporcion', { valor: p.proporciones[r], rol: t(`color.rol.${r}`).toLocaleLowerCase('es') })).join(' · ')}
      </p>
    </div>
  );
}

export function Propuestas() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const { propuestas } = analisis.color;
  const elegir = useApp((s) => s.elegirPropuesta);
  const otra = useApp((s) => s.otraOpcion);
  const activa = propuestaActiva(propuestas, proyecto.propuestaElegidaId);
  const supuestas = idsSupuestos(analisis.efectivas);

  return (
    <ul className="grid gap-5 md:grid-cols-2">
      {propuestas.map((p) => {
        const nombre = t(`color.estrategia.nombre.${p.estrategia}`);
        const elegida = proyecto.propuestaElegidaId === p.estrategia;
        return (
          <Tarjeta key={p.estrategia} as="li" className={`flex flex-col gap-4 ${p === activa ? 'ring-2 ring-acento' : ''}`}>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold">{nombre}</h3>
                {p.recomendada && <span className="rounded bg-acento-suave px-2 font-medium">{t('color.lab.recomendada')}</span>}
                {elegida && <span className="rounded bg-superficie-2 px-2 font-medium">{t('color.lab.elegida')}</span>}
              </div>
              <p className="text-texto-suave">{t('color.lab.familia', { familia: paletaPorId.get(p.familiaId)?.nombre ?? p.familiaId })}</p>
            </div>
            <BarraProporcion p={p} />
            <ul className="space-y-2">
              {ROLES.map((r) => (
                <li key={r} className="flex flex-wrap items-center justify-between gap-x-3">
                  <Muestra hex={p.colores[r]} />
                  <span className="text-texto-suave">
                    {t(`color.rol.${r}`)}{p.fijos[r] && <> · <strong className="text-texto">{t(`color.lab.fijo.${p.fijos[r]}`)}</strong></>}
                  </span>
                </li>
              ))}
            </ul>
            {p.acentosAlternativos.length > 0 && (
              <div>
                <p>{t('color.lab.acentoAlternativo')}</p>
                <ul className="mt-1 flex flex-wrap gap-3">{p.acentosAlternativos.map((h) => <li key={h}><Muestra hex={h} tamano="sm" /></li>)}</ul>
              </div>
            )}
            <Razones razones={p.razones} supuestas={supuestas} />
            {p.avisos.map((a) => <Aviso key={a.texto} tipo="aviso">{a.texto}</Aviso>)}
            {p.alertasDaltonismo.map((a) => <Aviso key={a} tipo="aviso">{a}</Aviso>)}
            <div className="mt-auto flex flex-wrap gap-3">
              <Boton variante={elegida ? 'secundario' : 'primario'} aria-pressed={elegida} onClick={() => elegir(proyecto.id, p.estrategia)}>
                {elegida ? t('color.lab.elegida') : t('color.lab.elegir')}
              </Boton>
              <Boton onClick={() => otra(proyecto.id, p.estrategia)} aria-label={t('color.lab.otraOpcionAria', { nombre })}>{t('color.lab.otraOpcion')}</Boton>
            </div>
          </Tarjeta>
        );
      })}
    </ul>
  );
}
