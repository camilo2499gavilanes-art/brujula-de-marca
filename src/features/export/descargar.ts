import { nombreArchivo, serializarProyecto } from '../../store/importar';
import { analizar, calibradoActual } from '../../store/useAnalisis';
import type { ProyectoGuardado } from '../../types';

/** Descarga una URL (blob: o data:) con un nombre de archivo. */
export function descargarUrl(url: string, archivo: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = archivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function descargarBlob(blob: Blob, archivo: string) {
  const url = URL.createObjectURL(blob);
  descargarUrl(url, archivo);
  // Safari en iPhone pregunta antes de descargar: si la URL se libera antes de que la persona responda, la descarga falla.
  setTimeout(() => URL.revokeObjectURL(url), 40000);
}

export function descargarTexto(texto: string, archivo: string, tipo = 'text/plain') {
  descargarBlob(new Blob([texto], { type: `${tipo};charset=utf-8` }), archivo);
}

/** Nombre de archivo para un entregable: brujula-<marca>-<pieza>.<extension> */
export function archivoDe(p: Pick<ProyectoGuardado, 'nombre'>, pieza: string, extension: string): string {
  return nombreArchivo(p).replace(/-\d{4}-\d{2}-\d{2}\.json$/, `-${pieza}.${extension}`);
}

/** Descarga el proyecto en JSON, con una foto de los puntajes del momento. */
export function descargarProyecto(p: ProyectoGuardado) {
  const { personalidad } = analizar(p, calibradoActual());
  const conPuntajes: ProyectoGuardado = personalidad.principal && personalidad.secundario
    ? { ...p, puntajes: { personalidad: personalidad.dimensiones, arquetipos: personalidad.arquetipos, principal: personalidad.principal, secundario: personalidad.secundario } }
    : p;
  descargarBlob(new Blob([serializarProyecto(conPuntajes)], { type: 'application/json' }), nombreArchivo(p));
}
