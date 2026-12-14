import { useT } from '../../app/contexto';
import { BLOQUES, type Avance } from '../../engine/recorrido';
import type { Bloque } from '../../types';

/** Progreso por bloque: letra, barra y conteo en texto (el color no va solo). */
export function Progreso({ avance, actual, indice, total }: { avance: Avance; actual: Bloque; indice: number; total: number }) {
  const t = useT();
  const visibles = BLOQUES.filter((b) => avance.porBloque[b].total > 0);
  return (
    <div>
      <p className="font-medium">{indice >= 0 ? t('cuestionario.progreso', { n: indice + 1, total }) : ''}</p>
      <ol aria-label={t('cuestionario.progresoBloques')} className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${visibles.length}, minmax(0, 1fr))` }}>
        {visibles.map((b) => {
          const { respondidas, total: tb } = avance.porBloque[b];
          const nombre = t(`bloques.${b}`);
          return (
            <li key={b} aria-label={t('cuestionario.bloqueEstado', { letra: b, nombre, respondidas, total: tb })} aria-current={b === actual ? 'step' : undefined}>
              <span aria-hidden="true" className={`block text-center ${b === actual ? 'font-bold text-texto' : 'text-texto-suave'}`}>{b}</span>
              <span aria-hidden="true" className={`mt-1 block h-2 overflow-hidden rounded-full bg-superficie-2 ${b === actual ? 'outline-2 outline-offset-1 outline-acento' : ''}`}>
                <span className="block h-full bg-acento" style={{ width: `${(respondidas / tb) * 100}%` }} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
