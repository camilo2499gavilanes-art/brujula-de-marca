// Núcleo de textos: todo lo que ve el usuario vive en es.json, con variantes "tu" y "usted" cuando hace falta.
import es from './es.json';

export type TratoUI = 'tu' | 'usted';
type Variables = Record<string, string | number>;

function buscar(clave: string): unknown {
  return clave.split('.').reduce<unknown>((nodo, parte) => (nodo && typeof nodo === 'object' ? (nodo as Record<string, unknown>)[parte] : undefined), es);
}

export function existeClave(clave: string): boolean {
  return buscar(clave) !== undefined;
}

/** Texto para una clave, conjugado según el trato e interpolando {variables}. */
export function traducir(clave: string, variables: Variables = {}, trato: TratoUI = 'tu'): string {
  let nodo = buscar(clave);
  if (nodo && typeof nodo === 'object' && !Array.isArray(nodo) && 'tu' in nodo) nodo = (nodo as Record<TratoUI, string>)[trato];
  if (typeof nodo !== 'string') {
    if (import.meta.env?.DEV) console.warn(`Texto sin definir: ${clave}`);
    return clave;
  }
  return nodo.replace(/\{(\w+)\}/g, (m, k: string) => (k in variables ? String(variables[k]) : m));
}

/** Para entradas que son listas (p. ej. [nombre, descripción]). */
export function lista(clave: string): string[] {
  const nodo = buscar(clave);
  return Array.isArray(nodo) ? nodo.map(String) : [];
}
