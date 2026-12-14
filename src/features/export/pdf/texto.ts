// Limpieza de textos para el PDF: las fuentes de marca traen solo el subconjunto latino de Fontsource, así que los
// emojis y los símbolos fuera de ese rango saldrían como cuadros vacíos. Se cambian por un equivalente o se quitan.

const CAMBIOS: Record<string, string> = { '↔': '-', '→': '-', '←': '-', '≥': '>=', '≤': '<=', '✓': '', '✔': '' };

/** Rangos del subconjunto "latin" de Fontsource (los mismos de su unicode-range). */
const LATIN = /[\u0000-\u00FF\u0131\u0152\u0153\u02BB\u02BC\u02C6\u02DA\u02DC\u0304\u0308\u0329\u2000-\u206F\u20AC\u2122\u2191\u2193\u2212\u2215\uFEFF\uFFFD]/u;

export function limpiar(s: string): string {
  let out = '';
  for (const ch of s.normalize('NFC')) {
    if (ch in CAMBIOS) out += CAMBIOS[ch];
    else if (LATIN.test(ch)) out += ch;
  }
  return out.replace(/[ \t]{2,}/g, ' ');
}

/** Limpia todos los textos de un objeto, menos imágenes y enlaces. */
export function limpiarTodo<T>(v: T): T {
  if (typeof v === 'string') return (v.startsWith('data:') || /^https?:/.test(v) ? v : limpiar(v)) as T;
  if (Array.isArray(v)) return v.map(limpiarTodo) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpiarTodo(x)])) as T;
  return v;
}
