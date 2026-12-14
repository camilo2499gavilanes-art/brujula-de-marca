import { nombreArchivo, serializarProyecto } from '../../store/importar';
import { analizar } from '../../store/useAnalisis';
import type { ProyectoGuardado } from '../../types';

/** Descarga el proyecto en JSON, con una foto de los puntajes del momento. */
export function descargarProyecto(p: ProyectoGuardado) {
  const { personalidad } = analizar(p);
  const conPuntajes: ProyectoGuardado = personalidad.principal && personalidad.secundario
    ? { ...p, puntajes: { personalidad: personalidad.dimensiones, arquetipos: personalidad.arquetipos, principal: personalidad.principal, secundario: personalidad.secundario } }
    : p;
  const blob = new Blob([serializarProyecto(conPuntajes)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo(p);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
