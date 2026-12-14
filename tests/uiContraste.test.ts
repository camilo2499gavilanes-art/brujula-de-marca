// La interfaz de la app cumple WCAG 2.2 AA: se verifican los pares de tokens de src/index.css.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wcagContrast } from 'culori';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
function tokens(selector: string): Record<string, string> {
  const bloque = css.slice(css.indexOf(`${selector} {`)).split('}')[0];
  return Object.fromEntries([...bloque.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
}
const TEXTO: [string, string][] = [
  ['texto', 'fondo'], ['texto', 'superficie'], ['texto', 'superficie-2'], ['texto', 'acento-suave'],
  ['texto-suave', 'fondo'], ['texto-suave', 'superficie'], ['texto-suave', 'superficie-2'], ['texto-suave', 'acento-suave'],
  ['acento', 'fondo'], ['acento', 'superficie'], ['acento', 'acento-suave'], ['acento-hover', 'superficie'], ['sobre-acento', 'acento'], ['sobre-acento', 'acento-hover'],
  ['error', 'superficie'], ['error', 'error-suave'], ['error', 'fondo'], ['aviso', 'aviso-suave'], ['aviso', 'superficie'], ['exito', 'superficie'],
  ['texto', 'error-suave'], ['texto', 'aviso-suave'],
];
const COMPONENTES: [string, string][] = [['borde-fuerte', 'superficie'], ['borde-fuerte', 'fondo'], ['borde-fuerte', 'superficie-2']];

describe.each([[':root'], ['.dark']])('tokens de la interfaz en %s', (selector) => {
  const t = tokens(selector);
  it.each(TEXTO)('%s sobre %s llega a 4.5:1', (a, b) => {
    expect(wcagContrast(t[a], t[b])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(COMPONENTES)('%s sobre %s llega a 3:1 (bordes de controles)', (a, b) => {
    expect(wcagContrast(t[a], t[b])).toBeGreaterThanOrEqual(3);
  });
});
