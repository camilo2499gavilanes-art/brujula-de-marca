// Genera src/features/typography/cargadores.ts desde src/data/fonts.json.
// Uso: node scripts/generarCargadores.mjs
// Vite necesita rutas literales en import() para separar cada fuente en su propio archivo.
import { readFileSync, writeFileSync } from 'node:fs';

const { fuentes } = JSON.parse(readFileSync('src/data/fonts.json', 'utf8'));
const lineas = fuentes.map((x) => {
  const pesos = [...new Set([x.pesoTitulo, ...x.pesosTexto])].sort((a, b) => a - b);
  return `  '${x.nombre}': {\n${pesos.map((p) => `    ${p}: () => import('@fontsource/${x.paquete}/latin-${p}.css'),`).join('\n')}\n  },`;
});
writeFileSync(
  'src/features/typography/cargadores.ts',
  `// Generado por scripts/generarCargadores.mjs desde src/data/fonts.json: no editar a mano.
// Cada fuente se descarga solo cuando se previsualiza.
export const CARGADORES: Record<string, Record<number, () => Promise<unknown>>> = {
${lineas.join('\n')}
};
`,
);
