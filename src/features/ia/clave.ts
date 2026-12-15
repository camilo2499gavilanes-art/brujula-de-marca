// La clave de la API de Anthropic: solo en este navegador, en su propia entrada de localStorage.
// No pasa por el store (IndexedDB), así que nunca entra en los respaldos, los proyectos exportados ni los enlaces.
import { useSyncExternalStore } from 'react';

export const ENTRADA_CLAVE = 'brujula-de-marca:clave-anthropic';
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

export function leerClave(): string {
  try { return globalThis.localStorage?.getItem(ENTRADA_CLAVE) ?? ''; } catch { return ''; }
}

/** Guarda la clave sin espacios. Devuelve false si el navegador no deja guardar. */
export function guardarClave(clave: string): boolean {
  const limpia = clave.trim();
  if (!limpia) return false;
  try { globalThis.localStorage.setItem(ENTRADA_CLAVE, limpia); avisar(); return true; } catch { return false; }
}

export function borrarClave(): void {
  try { globalThis.localStorage?.removeItem(ENTRADA_CLAVE); } catch { /* nada que borrar */ }
  avisar();
}

/** Los últimos cuatro caracteres, para reconocer la clave sin mostrarla. */
export const finDeClave = (clave: string) => clave.slice(-4);

export function useClave(): string {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, leerClave, () => '');
}
