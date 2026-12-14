// Genera docs/efectos-calibrables.md desde src/data/questions.json.
// Lista los efectos que el brief no traía y que se redactaron como "valor inicial calibrable" (decisión 4).
// Uso: npm run efectos
import { readFileSync, writeFileSync } from 'node:fs';

const leer = (r) => JSON.parse(readFileSync(new URL(`../src/data/${r}`, import.meta.url), 'utf8'));
const preguntas = leer('questions.json');
const dims = Object.fromEntries(leer('dimensions.json').map((d) => [d.id, d.nombre]));
const arqs = Object.fromEntries(leer('archetypes.json').map((a) => [a.id, a.nombre]));
const fams = Object.fromEntries(leer('palettes.json').map((f) => [f.id, f.nombre]));

// Qué se redactó (pregunta → opciones; '*' = todas).
const BORRADORES = { E3: '*', C2: '*', D6: ['similar', 'alto'], B5: ['sostenibilidad', 'simplicidad'], G1: '*', F3: '*', F5: '*' };

const num = (v) => (v > 0 ? `+${v}` : `${v}`).replace('-', '−');
function efectos(e) {
  if (!e) return '(sin efecto)';
  const partes = [];
  for (const [d, v] of Object.entries(e.personalidad ?? {})) partes.push(`${dims[d] ?? d} ${num(v)}`);
  for (const [a, v] of Object.entries(e.arquetipos ?? {})) partes.push(`${arqs[a] ?? a} ${num(v)}`);
  for (const [k, v] of Object.entries(e.mapa ?? {})) partes.push(`mapa ${k} ${num(v)}`);
  for (const [f, v] of Object.entries(e.bonusFamilias ?? {})) partes.push(`familia ${fams[f] ?? f} ${num(v)}`);
  for (const k of Object.keys(e).filter((k) => !['personalidad', 'arquetipos', 'mapa', 'bonusFamilias'].includes(k))) partes.push(`${k}: ${JSON.stringify(e[k])}`);
  return partes.join(', ') || '(sin efecto)';
}

let md = `# Efectos calibrables (borrador para revisión)

Generado con \`npm run efectos\` desde \`src/data/questions.json\`. No editar a mano: se cambia el JSON y se regenera.

El brief no definía estos efectos. Se redactaron como **valor inicial calibrable** (decisión 4 del plan de la Fase 1)
siguiendo la lógica de los que sí trae el brief. Revísalos y corrige los pesos en el JSON; las pruebas de
\`tests/personality.test.ts\` dicen si un cambio rompe un comportamiento esperado.

Reglas del motor que aplican a todos:
- Deslizadores bipolares: efecto = (derecha − izquierda) × (valor − 4) / 3, así el polo opuesto resta.
- E3: las palabras marcadas «NUNCA» restan la mitad de su efecto.
- Puntaje de dimensión = 50 + 50 × suma / máximo posible de lo respondido, recortado a 0–100.
- Arquetipos: E4 pesa el doble que las señales indirectas, (2 × E4 + indirectas) / 3, cada parte normalizada aparte.
`;

for (const [id, cuales] of Object.entries(BORRADORES)) {
  const p = preguntas.find((x) => x.id === id);
  md += `\n## ${id} · ${p.titulo}\n\n| Opción | Efecto |\n|---|---|\n`;
  for (const o of p.opciones ?? []) if (cuales === '*' || cuales.includes(o.id)) md += `| ${o.etiqueta} | ${efectos(o.efectos)} |\n`;
  for (const d of p.deslizadores ?? []) {
    md += `| ${d.izquierda.etiqueta} (polo izquierdo) | ${efectos(d.izquierda.efectos)} |\n`;
    md += `| ${d.derecha.etiqueta} (polo derecho) | ${efectos(d.derecha.efectos)} |\n`;
  }
}
writeFileSync(new URL('../docs/efectos-calibrables.md', import.meta.url), md);
console.log('docs/efectos-calibrables.md actualizado');
