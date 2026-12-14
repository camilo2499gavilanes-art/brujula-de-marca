// Genera src/features/typography/cargadores.ts desde src/data/fonts.json.
// Uso: node scripts/generarCargadores.mjs
// Vite necesita rutas literales en import() para separar cada fuente en su propio archivo.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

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

// Archivos WOFF para el PDF (react-pdf lee WOFF, no WOFF2). Con ?url, Vite los publica como archivos aparte
// y solo se descargan al generar un PDF; el service worker los guarda en la caché de fuentes.
const faltan = [];
const imports = [];
const mapa = fuentes.map((x, i) => {
  const pesos = [...new Set([x.pesoTitulo, ...x.pesosTexto])].sort((a, b) => a - b);
  return `  '${x.nombre}': { ${pesos.map((p) => {
    const ruta = `@fontsource/${x.paquete}/files/${x.paquete}-latin-${p}-normal.woff`;
    if (!existsSync(`node_modules/${ruta}`)) faltan.push(ruta);
    imports.push(`import f${i}_${p} from '${ruta}?url';`);
    return `${p}: f${i}_${p}`;
  }).join(', ')} },`;
});
if (faltan.length) throw new Error(`Faltan archivos WOFF: ${faltan.join(', ')}`);
writeFileSync(
  'src/features/export/pdf/archivosWoff.ts',
  `// Generado por scripts/generarCargadores.mjs desde src/data/fonts.json: no editar a mano.
// Fuentes de marca en WOFF para el PDF, por nombre y peso.
${imports.join('\n')}

export const ARCHIVOS_WOFF: Record<string, Record<number, string>> = {
${mapa.join('\n')}
};
`,
);
