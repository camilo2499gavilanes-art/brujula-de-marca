// Recorrido Exprés completo en un navegador real (Playwright + Chromium):
// bienvenida → configuración → 20 preguntas → diagnóstico → color → tipografía y voz → kit → exportar (PNG, PDF, tokens, JSON)
// → recarga y exportación del manual SIN CONEXIÓN.
// Uso: npm run build && npm run e2e   (levanta `vite preview` solo y lo apaga al terminar)
// Capturas en tests/e2e/capturas/ (ignoradas por git).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
const raiz = fileURLToPath(new URL('../..', import.meta.url));
const capturas = fileURLToPath(new URL('./capturas/', import.meta.url));
mkdirSync(capturas, { recursive: true });

const PUERTO = 4179;
const BASE = `http://localhost:${PUERTO}/`;
const ancho = process.argv.includes('--movil') ? { width: 390, height: 844 } : { width: 1280, height: 900 };

const servidor = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PUERTO), '--strictPort'], { cwd: raiz, stdio: 'pipe' });
const listo = new Promise((ok, mal) => {
  servidor.stdout.on('data', (d) => { if (String(d).includes(String(PUERTO))) ok(); });
  servidor.on('exit', (c) => mal(new Error(`vite preview terminó (${c})`)));
  setTimeout(() => mal(new Error('vite preview no arrancó')), 20000);
});

/** Páginas de un PDF: texto de cada una y su tamaño en puntos. */
async function leerPdf(ruta) {
  const pdf = await getDocument({ data: new Uint8Array(readFileSync(ruta)), useSystemFonts: false, verbosity: 0,
    standardFontDataUrl: `${raiz}node_modules/pdfjs-dist/standard_fonts/` }).promise;
  const paginas = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pagina = await pdf.getPage(i);
    const c = await pagina.getTextContent();
    paginas.push({ texto: c.items.map((x) => x.str ?? '').join(' ').replace(/\s+/g, ' '), ancho: pagina.view[2], alto: pagina.view[3] });
  }
  return paginas;
}
/** Familias de letra incrustadas en un PDF (sin el prefijo del subconjunto). */
const fuentesPdf = (ruta) => [...new Set([...readFileSync(ruta, 'latin1').matchAll(/\/BaseFont\s*\/(?:[A-Z]{6}\+)?([^\s/<>\[\]]+)/g)].map((m) => m[1]))];
const medidasPng = (ruta) => { const b = readFileSync(ruta); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
const SECCIONES_MANUAL = Object.values(JSON.parse(readFileSync(`${raiz}src/i18n/es.json`, 'utf8')).manual.seccion);

const pasos = [];
const ok = (texto) => { pasos.push(texto); console.log(`  ✓ ${texto}`); };
const errores = [];
let navegador;

async function principal() {
  await listo;
  navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: ancho, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await contexto.newPage();
  page.setDefaultTimeout(8000);
  globalThis.__pagina = page;
  page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => errores.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  const foto = (n) => page.screenshot({ path: `${capturas}${n}.png`, fullPage: true });
  const main = page.locator('main');

  // 1. Bienvenida
  await page.goto(BASE);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await foto('01-inicio');
  ok('La bienvenida carga');
  await page.evaluate(() => navigator.serviceWorker?.ready);
  ok('El service worker queda activo después de la primera carga');

  // 2. Configuración (trato usted para probar la conjugación)
  await page.getByRole('link', { name: 'Nueva marca' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await main.getByRole('alert').waitFor();
  ok('Sin sector, el formulario avisa con texto y no avanza');
  await page.locator('#nombre').fill('Café La Montaña');
  const marcar = (sel) => page.locator(sel).locator('xpath=ancestor::label[1]').click();
  await marcar('input[name="nicho"][value="agro_natural"]');
  await page.locator('input[name="etapa"]').nth(1).locator('xpath=ancestor::label[1]').click(); // marca nueva
  await page.locator('input[name="trato"]').nth(1).locator('xpath=ancestor::label[1]').click(); // usted
  await foto('02-configuracion');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.waitForURL(/preguntas\/B1/);
  ok('Configuración guardada; arranca en B1 (A1–A3 ya quedan respondidas)');

  // 3. Las preguntas del Exprés
  const textarea = (txt) => main.locator('textarea').first().fill(txt);
  const chips = async (grupo, n) => { const l = main.locator('[role="group"]').nth(grupo).locator('label'); for (let i = 0; i < n; i++) await l.nth(i).click(); };
  const radio = (i) => main.locator('[role="radiogroup"] label').nth(i).click();
  const responder = {
    B1: () => textarea('Llevamos café de nuestra finca en Caldas a las casas de la ciudad, tostado cada semana.'),
    B3: () => textarea('Que el café de origen se tome en cada casa colombiana, no solo afuera.'),
    B4: () => textarea('Mi abuelo sembró los primeros cafetos en 1968 y yo heredé su finca.'),
    B5: async () => {
      await chips(0, 3);
      // Se intenta avanzar sin frases: debe aparecer el error de validación.
      await page.getByRole('button', { name: /Siguiente/ }).click();
      await page.locator('#errores-pregunta').waitFor();
      ok('B5: sin la frase de cada valor, aparece el error y no avanza');
      const campos = main.locator('ul input');
      for (let i = 0; i < await campos.count(); i++) await campos.nth(i).fill('Lo mostramos en cada visita a la finca');
    },
    C1: async () => { await chips(0, 2); await textarea('Familias jóvenes de Manizales que cuidan lo que compran'); },
    C3: async () => {
      await page.getByRole('button', { name: 'Aún no lo sé' }).click();
      await main.getByRole('status').filter({ hasText: 'Aún no lo sé' }).waitFor();
      ok('C3: «Aún no lo sé» queda marcado como pendiente');
    },
    D1: async () => {
      const campos = main.locator('input:not([type])');
      await campos.nth(0).fill('Café Juan Valdez');
      await campos.nth(1).fill('Está en todas partes');
      await campos.nth(2).fill('Se siente lejano');
    },
    D3: async () => { const r = main.locator('input[type="range"]').first(); await r.focus(); await page.keyboard.press('End'); },
    D4: async () => {
      const campos = main.locator('input:not([type])');
      await campos.nth(0).fill('café de finca');
      await campos.nth(1).fill('tuesta cada lote el día que lo despacha');
      await main.getByText('No', { exact: true }).first().click();
    },
    D6: () => radio(0), // más económico
    E2: async () => {
      const r = main.locator('input[type="range"][id$="cercana_exclusiva"]'); await r.focus(); await page.keyboard.press('End'); // muy exclusiva (choca con «más económico»)
      const c = main.locator('input[type="range"][id$="tranquila_energica"]'); await c.focus(); await page.keyboard.press('Home');
    },
    E3: async () => { await chips(0, 3); const no = main.locator('[role="group"]').nth(1).locator('label:not(:has(input:disabled))'); for (let i = 0; i < 3; i++) await no.nth(i).click(); },
    E4: async () => { const b = main.locator('ul button[aria-pressed]'); await b.nth(0).click(); await b.nth(1).click(); },
    F1: () => chips(0, 3),
    F2: () => chips(0, 2),
    F4: async () => {
      await main.locator('fieldset').first().locator('input:not([type])').fill('#6B3E26');
      await main.locator('fieldset').first().getByRole('button', { name: 'Agregar', exact: true }).click();
    },
    G1: () => radio(1), // usted
  };

  const vistas = new Set();
  let mitad = false;
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    const url = page.url();
    if (/diagnostico/.test(url)) break;
    const pid = url.match(/preguntas\/([A-I]\d+)/)?.[1];
    if (!pid) throw new Error(`URL inesperada: ${url}`);
    if (vistas.has(pid)) throw new Error(`La pregunta ${pid} no avanzó`);
    vistas.add(pid);
    await page.getByRole('heading', { level: 1 }).waitFor();
    if (await main.getByText(/por la mitad/).count()) mitad = true;
    if (responder[pid]) await responder[pid]();
    if (pid === 'E4') await foto('04-pregunta-E4');
    if (pid === 'B5') await foto('03-pregunta-B5');
    await page.getByRole('button', { name: /Siguiente|Ver diagnóstico/ }).click();
    await page.waitForURL((u) => u.href !== url);
  }
  ok(`Respondidas ${vistas.size} pantallas del Exprés: ${[...vistas].join(', ')}`);
  if (mitad) ok('Aparece el mensaje de mitad del recorrido');

  // 4. Diagnóstico
  await page.getByRole('heading', { level: 1, name: 'Diagnóstico' }).waitFor();
  const radar = await main.getByRole('img', { name: /Radar de personalidad/ }).getAttribute('aria-label');
  ok(`Radar: ${radar}`);
  const principal = await main.locator('article').first().locator('h3').textContent();
  ok(`Personaje de fondo principal: ${principal}`);
  const tensiones = await main.getByRole('button', { name: 'Mantener' }).count();
  ok(`Tensiones detectadas: ${tensiones}`);
  await foto('05-diagnostico');
  if (tensiones > 0) {
    await main.getByRole('button', { name: 'Mantener' }).first().click();
    await main.getByText(/mantenerla a propósito/).waitFor();
    ok('«Mantener» guarda la decisión');
  }
  if (await main.getByText('C3 · ').count()) ok('C3 aparece en tareas pendientes');
  if (await main.getByText(/Supuestos del modo Exprés/).count()) ok('Los supuestos del nicho se listan');

  // Cambiar una respuesta actualiza el diagnóstico sin recargar (criterio 2)
  const antes = radar;
  await page.goto(page.url().replace('diagnostico', 'preguntas/E2?volver=diagnostico'));
  const r = main.locator('input[type="range"][id$="seria_divertida"]'); await r.focus(); await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Volver al diagnóstico' }).click();
  const despues = await main.getByRole('img', { name: /Radar de personalidad/ }).getAttribute('aria-label');
  if (antes === despues) throw new Error('El radar no cambió al ajustar E2');
  ok(`Ajustar E2 desde el diagnóstico cambia el radar: ${despues}`);

  // 4b. Laboratorio de color (Fase 2)
  await page.getByRole('link', { name: /Color/ }).first().click();
  await main.getByRole('heading', { level: 1, name: 'Laboratorio de color' }).waitFor();
  const tarjetas = main.getByRole('heading', { level: 3, name: /^(Fiel a (tu|su) sector|(Tu|Su) diferencia|Equilibrio|Atrevida)$/ });
  if (await tarjetas.count() !== 4) throw new Error(`No aparecen las cuatro propuestas: ${await tarjetas.allTextContents()}`);
  if (await main.getByText('Recomendada', { exact: true }).count() !== 1) throw new Error('Debe haber una sola propuesta recomendada');
  ok('Color: cuatro propuestas, una recomendada');
  const familiaAtrevida = async () => (await main.getByRole('heading', { level: 3, name: 'Atrevida' }).locator('xpath=../following-sibling::p').textContent());
  const fam0 = await familiaAtrevida();
  await main.getByRole('button', { name: /Otra opción para «Atrevida»/ }).click();
  if (await familiaAtrevida() === fam0) throw new Error('«Otra opción» no cambió la familia');
  ok(`Color: «Otra opción» cambia la familia (${fam0.trim()} → ${(await familiaAtrevida()).trim()})`);
  await main.getByRole('button', { name: 'Elegir esta' }).first().click();
  await main.getByRole('heading', { level: 2, name: /Detalle de «Fiel a (tu|su) sector»/ }).waitFor();
  await main.getByRole('button', { name: 'Fijar el Acento' }).click();
  await main.getByRole('button', { name: 'Liberar el Acento' }).waitFor();
  await main.getByRole('button', { name: 'Editar' }).first().click();
  await main.getByLabel('Código HEX').fill('#7B2CBF');
  await main.getByRole('button', { name: 'Aplicar' }).click();
  await main.getByText('#7B2CBF').first().waitFor();
  ok('Color: elegir, fijar y editar un color (queda fijo)');
  await main.getByLabel('Temperatura').fill('90');
  await main.getByRole('button', { name: 'Volver al punto calculado' }).click();
  await main.getByLabel('Deuteranopia').check();
  if (await main.getByRole('img', { name: /: boceto con los colores/ }).count() < 8) throw new Error('Faltan bocetos de aplicaciones');
  if (await main.getByRole('cell', { name: /:1$/ }).count() !== 10) throw new Error('La matriz de contraste no tiene diez pares');
  ok('Color: mover el punto y volver al calculado, simular daltonismo, matriz de 10 pares y bocetos');
  await foto('05b-color');

  // 4c. Tipografía y voz (Fase 2)
  await main.getByRole('link', { name: 'Seguir con tipografía y voz' }).click();
  await main.getByRole('heading', { level: 1, name: 'Tipografía y voz' }).waitFor();
  const botonesPar = main.locator('button[aria-pressed]').filter({ hasText: /par/i });
  if (await botonesPar.count() !== 3) throw new Error(`Debe haber tres pares: ${await botonesPar.allTextContents()}`);
  await main.getByText('¿Qué pasó, señor Núñez? ¡El pingüino ganó en Cali!').first().waitFor();
  await page.waitForFunction(() => ![...document.querySelectorAll('main [role="status"]')].some((n) => n.textContent.includes('Cargando la letra')), null, { timeout: 15000 });
  if (await main.getByText('No se pudo cargar esta letra').count()) throw new Error('Una fuente no cargó');
  const familias = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
  if (familias.length < 5) throw new Error(`Faltan fuentes cargadas: ${familias}`);
  ok(`Tipografía: tres pares con la frase de prueba y sus fuentes cargadas bajo demanda (${[...new Set(familias)].join(', ')})`);
  await main.getByRole('button', { name: /^Elegir este par/ }).first().click();
  if (await main.locator('button[aria-pressed="true"]').filter({ hasText: /par/i }).count() !== 1) throw new Error('Debe quedar un solo par elegido');
  if (await main.getByRole('cell', { name: /^«/ }).count() !== 6) throw new Error('La tabla «Así sí / Así no» no tiene tres ejemplos');
  const radios = main.getByRole('radio');
  if (await radios.count() !== 5) throw new Error('No hay cinco eslóganes');
  await radios.nth(2).check();
  ok('Tipografía y voz: elegir otro par, «Así sí / Así no» con tres ejemplos y cinco eslóganes');
  await main.getByRole('button', { name: 'Editar «Bio de Instagram»' }).click();
  await main.getByLabel('Texto de «Bio de Instagram»').fill('Café de finca, tostado cada semana.');
  await main.getByRole('button', { name: 'Guardar' }).click();
  await main.getByText('Café de finca, tostado cada semana.').waitFor();
  await main.getByText('Editado por usted').first().waitFor();
  ok('Voz: un texto editado queda guardado y marcado');
  // Criterio 6: pasar el trato a «vos» desde la pantalla y ver los textos conjugados sin recargar.
  if (!(await main.getByText(/Escríbanos/).count())) throw new Error('Con trato usted los textos deben decir «Escríbanos»');
  await main.getByRole('link', { name: 'Ajustar G1 · Trato' }).click();
  await radio(2);
  await page.getByRole('button', { name: 'Volver a tipografía y voz' }).click();
  await main.getByRole('heading', { level: 1, name: 'Tipografía y voz' }).waitFor();
  await main.getByText(/Escribinos/).first().waitFor();
  if (await main.getByText(/Escríbanos/).count()) throw new Error('Quedó un «Escríbanos» con trato vos');
  ok('Voz: al pasar el trato a vos, los textos se conjugan al voseo sin recargar');
  await foto('05c-tipografia');

  // Descarga lo que dispara un botón de main y devuelve la ruta temporal y el nombre sugerido.
  const bajar = async (nombre) => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), main.getByRole('button', { name: nombre }).first().click()]);
    return { ruta: await d.path(), archivo: d.suggestedFilename() };
  };

  // 4d. Kit de marca (Fase 2)
  await main.getByRole('link', { name: 'Ir al kit de marca' }).click();
  await main.getByRole('heading', { level: 1, name: 'Kit de marca' }).waitFor();
  await main.getByRole('img', { name: /^Brand board de Café La Montaña/ }).waitFor();
  for (const clave of ['Propósito', 'Misión', 'Valores', 'Eslogan']) {
    if (!(await main.locator('dt', { hasText: clave }).count())) throw new Error(`La plataforma de marca no tiene «${clave}»`);
  }
  const solidez = await main.getByText(/^\d de 9$/).first().textContent();
  await main.getByRole('heading', { level: 2, name: 'Próximos pasos' }).waitFor();
  await main.getByRole('heading', { level: 2, name: 'Cómo saber si funciona' }).waitFor();
  ok(`Kit: brand board, plataforma con misión, índice de solidez (${solidez}), próximos pasos e indicadores`);
  const pngKit = await bajar('Descargar PNG (1920 × 1080)');
  if (medidasPng(pngKit.ruta) !== '1920x1080') throw new Error(`El PNG del kit mide ${medidasPng(pngKit.ruta)}`);
  ok(`Kit: el brand board se descarga en PNG de 1920 × 1080 (${pngKit.archivo})`);
  await foto('05d-kit');

  // 5. Exportar (criterio 7: el manual abre y trae todas sus secciones)
  await main.getByRole('link', { name: 'Ir a exportar' }).last().click();
  await main.getByRole('heading', { level: 1, name: 'Exportar' }).waitFor();
  const png = await bajar(/^Descargar PNG$/);
  if (medidasPng(png.ruta) !== '1920x1080') throw new Error(`El PNG mide ${medidasPng(png.ruta)}`);
  const board = await leerPdf((await bajar(/^Descargar PDF$/)).ruta);
  if (board.length !== 1 || board[0].ancho !== 960 || board[0].alto !== 540) throw new Error(`El PDF del board no es una página de 960 × 540: ${board.length} páginas`);
  ok('Exportar: brand board en PNG (1920 × 1080) y en PDF de una página');
  const manual = await bajar('Descargar manual (PDF)');
  const paginas = await leerPdf(manual.ruta);
  const textoManual = paginas.map((p) => p.texto).join(' ');
  if (paginas.length < 13 || paginas.length > 14) throw new Error(`El manual tiene ${paginas.length} páginas`);
  const faltan = SECCIONES_MANUAL.filter((s) => !textoManual.includes(s));
  if (faltan.length) throw new Error(`Al manual le faltan secciones: ${faltan.join(', ')}`);
  if (!textoManual.includes('Café La Montaña') || !textoManual.includes('#7B2CBF')) throw new Error('El manual no trae la marca o el color editado');
  if (!/SUPUESTO/.test(textoManual)) throw new Error('El manual Exprés no marca los supuestos');
  if (!paginas.every((p, i) => p.texto.includes(`Página ${i + 1} de ${paginas.length}`))) throw new Error('Falta el número de página en el pie');
  const fuentesManual = fuentesPdf(manual.ruta);
  if (!fuentesManual.some((f) => !/^Helvetica/.test(f))) throw new Error(`El manual no incrusta las letras de la marca: ${fuentesManual}`);
  ok(`Exportar: manual de ${paginas.length} páginas con sus ${SECCIONES_MANUAL.length} secciones, el color editado, supuestos marcados y letras ${fuentesManual.filter((f) => !/^Helvetica/.test(f)).join(', ')}`);
  const brief = await leerPdf((await bajar('Descargar PDF de una página')).ruta);
  if (brief.length !== 1 || !brief[0].texto.includes('Brief de logo')) throw new Error(`El brief no es una página: ${brief.length}`);
  ok('Exportar: brief de logo en PDF de una página');
  await main.getByRole('button', { name: 'Editar «Ideogram · Inglés»' }).click();
  await main.getByRole('textbox', { name: /Ideogram · Inglés/ }).fill('A warm coffee logo, hand drawn.');
  await main.getByRole('button', { name: 'Guardar' }).click();
  await main.getByText('A warm coffee logo, hand drawn.').waitFor();
  ok('Exportar: un prompt editado queda guardado');
  const botonesTokens = main.getByRole('button', { name: /^Descargar «/ });
  if (await botonesTokens.count() !== 5) throw new Error(`Se esperaban cinco archivos de tokens y hay ${await botonesTokens.count()}`);
  const tokens = [];
  for (let i = 0; i < 5; i++) {
    const [d] = await Promise.all([page.waitForEvent('download'), botonesTokens.nth(i).click()]);
    const contenido = readFileSync(await d.path(), 'utf8');
    if (!contenido.includes('7B2CBF') && !contenido.includes('7b2cbf')) throw new Error(`${d.suggestedFilename()} no trae el color editado`);
    if (d.suggestedFilename().endsWith('.json')) JSON.parse(contenido);
    tokens.push(d.suggestedFilename());
  }
  ok(`Exportar: cinco archivos de tokens con el color editado (${tokens.join(', ')})`);
  const descarga = await bajar('Descargar JSON');
  const rutaJson = descarga.ruta;
  const json = JSON.parse(readFileSync(rutaJson, 'utf8'));
  if (json.proyecto?.nombre !== 'Café La Montaña' && json.nombre !== 'Café La Montaña') throw new Error('El JSON no trae el proyecto');
  ok(`JSON exportado: ${descarga.archivo}`);
  await foto('06-exportar');

  // 5b. Enlace para el cliente (Fase 3): el cliente responde en otro navegador (su celular) y devuelve sus respuestas por enlace
  const urlProyecto = page.url().replace(/\/exportar.*/, '');
  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await page.locator('#consultor').fill('Ana Gómez');
  await page.goto(`${urlProyecto}/cliente`);
  await main.getByRole('heading', { level: 1, name: 'Enlace para el cliente' }).waitFor();
  const enlaceInv = await main.getByLabel('Enlace', { exact: true }).inputValue();
  if (!enlaceInv.startsWith(`${BASE}#/cliente/z`)) throw new Error(`Enlace para el cliente inesperado: ${enlaceInv}`);
  await main.getByRole('img', { name: 'Código QR del enlace para el cliente' }).waitFor();
  const waInv = await main.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href');
  if (!waInv.startsWith('https://wa.me/?text=') || !decodeURIComponent(waInv).includes(enlaceInv)) throw new Error('El mensaje de WhatsApp no lleva el enlace');
  await foto('12-enlace-cliente');
  ok(`Enlace para el cliente: ${enlaceInv.length} caracteres, con código QR y mensaje de WhatsApp`);

  const celular = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, acceptDownloads: true });
  const cli = await celular.newPage();
  cli.setDefaultTimeout(8000);
  cli.on('pageerror', (e) => errores.push(`cliente pageerror: ${e.message}`));
  cli.on('console', (m) => { if (m.type() === 'error') errores.push(`cliente console: ${m.text()}`); });
  const mainCli = cli.locator('main');
  await cli.goto(enlaceInv);
  await mainCli.getByRole('heading', { level: 1, name: 'Hola' }).waitFor();
  await mainCli.getByText(/^Ana Gómez le invita a responder unas preguntas sobre «Café La Montaña»/).waitFor();
  if (await cli.getByRole('link', { name: 'Proyectos' }).count()) throw new Error('El cliente ve la biblioteca del consultor');
  await cli.screenshot({ path: `${capturas}13a-cliente-bienvenida.png`, fullPage: true });
  await mainCli.getByRole('button', { name: 'Empezar' }).click();
  await mainCli.getByText('Para empezar, marque la autorización.').waitFor();
  await mainCli.getByLabel(/^Autorizo a Ana Gómez/).check();
  await mainCli.getByRole('button', { name: 'Empezar' }).click();
  await cli.waitForURL(/#\/c\/[^/]+\/B1$/);
  await mainCli.locator('textarea').first().fill('Que cada taza cuente la historia de la finca.');
  await mainCli.getByRole('button', { name: /Siguiente/ }).click();
  await cli.waitForURL(/#\/c\/[^/]+\/(?!B1$)[A-I]\d$/);
  if (await mainCli.getByRole('button', { name: 'Pasar a modo Estudio' }).count()) throw new Error('El cliente ve el modo Estudio');
  await cli.screenshot({ path: `${capturas}13-cliente-pregunta.png`, fullPage: true });
  ok('Cliente: abre el enlace sin la biblioteca, autoriza el uso de sus datos y responde desde el celular');
  await cli.goto(enlaceInv);
  await mainCli.getByText(/^Ya empezó: lleva 1 de \d+ preguntas\.$/).waitFor();
  await mainCli.getByRole('link', { name: 'Ir a enviar mis respuestas' }).click();
  await mainCli.getByRole('heading', { level: 1, name: '¡Gracias!' }).waitFor();
  const enlaceVuelta = await mainCli.getByLabel('Enlace con sus respuestas').inputValue();
  if (!enlaceVuelta.startsWith(`${BASE}#/respuestas/z`)) throw new Error(`Enlace de vuelta inesperado: ${enlaceVuelta}`);
  const waVuelta = await mainCli.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href');
  if (!decodeURIComponent(waVuelta).includes(enlaceVuelta)) throw new Error('El WhatsApp de vuelta no lleva el enlace');
  if (await cli.getByRole('heading', { name: /Diagnóstico|Personalidad de la marca/ }).count() || await cli.getByRole('link', { name: /Diagnóstico/ }).count()) throw new Error('El cliente ve el diagnóstico');
  await cli.screenshot({ path: `${capturas}14-cliente-gracias.png`, fullPage: true });
  ok(`Cliente: termina en un agradecimiento (sin diagnóstico) con un enlace de vuelta de ${enlaceVuelta.length} caracteres para WhatsApp`);
  await celular.close();

  await page.goto(enlaceVuelta);
  await main.getByRole('heading', { level: 1, name: 'Respuestas del cliente' }).waitFor();
  await main.getByText('Preguntas que ya tenían otra respuesta en el proyecto: 1.').waitFor();
  await main.getByText(/^Si es el cliente: este enlace es para su consultor/).waitFor(); // el trato del proyecto, no el de la biblioteca
  await foto('15-recibir-respuestas');
  await main.getByRole('button', { name: 'Usar las del cliente (1)' }).click();
  await main.getByText(/^Respuestas del cliente guardadas\. Nuevas: 0 · Reemplazadas: 1/).waitFor();
  await page.goto(`${urlProyecto}/preguntas/B1`);
  await main.getByText('Del cliente', { exact: true }).waitFor();
  if ((await main.locator('textarea').first().inputValue()) !== 'Que cada taza cuente la historia de la finca.') throw new Error('B1 no quedó con la respuesta del cliente');
  ok('Consultor: el enlace de vuelta muestra el conflicto, guarda la respuesta del cliente y la marca «Del cliente»');

  // 5c. IA opcional con clave (Fase 3), todavía con servidor: la API de Anthropic se simula en el navegador y se revisa
  // lo que manda el SDK (modelo, respaldo automático, clave y que el pedido no lleve colores ni fotos).
  const irAVoz = async () => {
    // Con los enlaces de la app (no page.goto): recargar justo después de un cambio puede ganarle al guardado en IndexedDB.
    await page.getByRole('link', { name: 'Proyectos', exact: true }).click();
    await main.getByRole('link', { name: /Café La Montaña/ }).first().click();
    await page.getByRole('link', { name: /Tipografía y voz/ }).first().click();
    await main.getByRole('heading', { level: 1, name: 'Tipografía y voz' }).waitFor();
  };
  const textoDe = (nombre) => main.locator('li').filter({ has: page.getByRole('heading', { name: nombre }) });
  await irAVoz();
  if (await main.getByRole('button', { name: /^Proponer con IA/ }).count()) throw new Error('La IA debe venir apagada');
  const modeloIA = JSON.parse(readFileSync(new URL('../../src/data/ia.json', import.meta.url))).modelos[0];
  const llamadasIA = [];
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
  await page.route('https://api.anthropic.com/**', async (route) => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    llamadasIA.push({ headers: await r.allHeaders(), cuerpo: r.postDataJSON() });
    if (llamadasIA.length === 1) {
      return route.fulfill({ status: 401, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }) });
    }
    const texto = JSON.stringify({ opciones: ['Que cada taza cuente la finca.', 'Café honesto, de la finca a tu mesa.', 'Café de la finca para quienes lo saborean despacio.'] });
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({
      id: 'msg_prueba', type: 'message', role: 'assistant', model: modeloIA.modelo, content: [{ type: 'text', text: texto }],
      stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 },
    }) });
  });
  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await main.getByLabel('Proponer textos con IA').check();
  if (!(await main.getByLabel(/^Con mi clave de Anthropic/).isChecked())) throw new Error('Por defecto se pide con la clave propia');
  await main.getByRole('button', { name: 'Guardar la clave' }).click();
  await main.getByText(/^Escrib[ea] la clave antes de guardarla\.$/).waitFor(); // Ajustes usa el trato de la app, no el del proyecto
  await main.getByLabel('Clave de la API de Anthropic').fill('  sk-ant-prueba-e2e-9876 ');
  await main.getByRole('button', { name: 'Guardar la clave' }).click();
  await main.getByText('Clave guardada en este navegador: termina en …9876').waitFor();
  await main.getByText(/respaldo automático está activo/).waitFor();
  await main.locator('[data-ajustes-ia]').screenshot({ path: `${capturas}18-ajustes-ia.png` });
  await irAVoz();
  const proposito = textoDe('Propósito');
  await proposito.getByRole('button', { name: 'Proponer con IA «Propósito»' }).click();
  const panelP = proposito.locator('[data-panel-ia]');
  await panelP.getByText('Antes del primer pedido').waitFor();
  await panelP.getByText(/No se envían fotos, colores ni datos de contacto/).waitFor();
  await panelP.getByRole('button', { name: 'Entendido, continuar' }).click();
  await panelP.getByText('Cada pedido se cobra en su cuenta de Anthropic.').waitFor();
  await panelP.getByRole('button', { name: `Pedir propuestas a ${modeloIA.nombre}` }).click();
  await panelP.getByText('Anthropic no reconoce la clave. Revise en Ajustes que esté bien copiada.').waitFor();
  await panelP.getByRole('button', { name: `Pedir propuestas a ${modeloIA.nombre}` }).click();
  await panelP.getByText(`Propuestas de ${modeloIA.nombre}`).waitFor();
  const conClave = panelP.locator('[data-propuesta]');
  if (await conClave.count() !== 3) throw new Error('Deben llegar tres propuestas de la API');
  // Con trato vos, «a tu mesa» es voseo válido: las tres pasan la revisión.
  const revisadasClave = await conClave.evaluateAll((ns) => ns.map((n) => n.getAttribute('data-revisada')).join(','));
  if (revisadasClave !== 'si,si,si') throw new Error(`Las propuestas de la API debían pasar la revisión: ${revisadasClave} · ${await panelP.textContent()}`);
  if (llamadasIA.length !== 2) throw new Error(`Se esperaban dos llamadas a la API (sin reintentos en el 401): ${llamadasIA.length}`);
  const ultima = llamadasIA.at(-1);
  // El SDK 1.x manda la clave como «Authorization: Bearer …» (antes iba en x-api-key); vale cualquiera de las dos.
  const claveEnviada = ultima.headers['x-api-key'] ?? ultima.headers.authorization?.replace(/^Bearer /, '');
  if (claveEnviada !== 'sk-ant-prueba-e2e-9876') throw new Error(`La clave no llega sin espacios: ${JSON.stringify(Object.keys(ultima.headers))}`);
  if (!String(ultima.headers['anthropic-beta']).includes('server-side-fallback-2026-07-01')) throw new Error(`Falta la beta del respaldo automático: ${ultima.headers['anthropic-beta']}`);
  if (ultima.cuerpo.model !== modeloIA.modelo || ultima.cuerpo.fallbacks !== 'default' || ultima.cuerpo.output_config?.format?.type !== 'json_schema') {
    throw new Error(`Parámetros inesperados: ${JSON.stringify({ model: ultima.cuerpo.model, fallbacks: ultima.cuerpo.fallbacks, output_config: ultima.cuerpo.output_config })}`);
  }
  const pedidoIA = JSON.stringify(ultima.cuerpo);
  if (pedidoIA.includes('sk-ant-')) throw new Error('La clave no debe ir en el cuerpo del pedido');
  if (!pedidoIA.includes('Café La Montaña') || !/voseo/i.test(pedidoIA)) throw new Error(`El pedido no trae la marca o el trato vos: ${pedidoIA}`);
  if (/#[0-9A-F]{6}\b|data:/i.test(pedidoIA)) throw new Error('El pedido lleva colores o imágenes');
  await panelP.getByRole('button', { name: 'Usar este texto (Opción 1)' }).click();
  await proposito.getByText('Que cada taza cuente la finca.').waitFor();
  await proposito.getByText('Texto guardado. La versión de plantilla se recupera con «Volver al texto sugerido».').waitFor();
  await page.unroute('https://api.anthropic.com/**');
  ok(`IA con clave (API simulada): apagada por defecto, avisa antes del primer pedido, explica el error de clave y el reintento trae tres propuestas revisadas; el pedido usa ${modeloIA.nombre} con el respaldo automático y no lleva colores ni fotos`);

  // 6. Sin conexión (criterio 1): se apaga el servidor y la app debe seguir funcionando desde la caché.
  servidor.kill();
  await new Promise((r) => servidor.once('exit', r));
  const caido = await fetch(BASE).then(() => false, () => true);
  if (!caido) throw new Error('El servidor sigue respondiendo');
  ok('Servidor apagado');
  await page.goto(BASE);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await main.getByText('Café La Montaña').first().waitFor();
  ok('Sin conexión: la app recarga y el proyecto sigue ahí');
  await main.getByRole('link', { name: /Café La Montaña/ }).first().click();
  await page.getByRole('link', { name: /Color/ }).first().click();
  await main.getByText('#7B2CBF').first().waitFor();
  ok('Sin conexión: el laboratorio de color abre con el color editado');
  await page.getByRole('link', { name: /Tipografía y voz/ }).first().click();
  await main.getByText('Café de finca, tostado cada semana.').waitFor();
  await page.waitForFunction(() => ![...document.querySelectorAll('main [role="status"]')].some((n) => n.textContent.includes('Cargando la letra')), null, { timeout: 15000 });
  if (await main.getByText('No se pudo cargar esta letra').count()) throw new Error('Sin conexión, una fuente ya vista no cargó');
  ok('Sin conexión: tipografía y voz abre con las fuentes ya vistas y el texto editado');
  await page.getByRole('link', { name: 'Exportar', exact: true }).first().click();
  await main.getByRole('heading', { level: 1, name: 'Exportar' }).waitFor();
  const manualSinRed = await bajar('Descargar manual (PDF)');
  const paginasSinRed = await leerPdf(manualSinRed.ruta);
  if (await main.getByText(/usa Helvetica/).count()) throw new Error('Sin conexión, el manual cayó a Helvetica');
  const fuentesSinRed = fuentesPdf(manualSinRed.ruta).filter((f) => !/^Helvetica/.test(f));
  if (!fuentesSinRed.length) throw new Error('Sin conexión, el manual no incrusta las letras de la marca');
  ok(`Sin conexión: el manual se exporta igual (${paginasSinRed.length} páginas, letras ${fuentesSinRed.join(', ')})`);
  await page.goto(BASE);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.getByRole('link', { name: 'Nueva marca' }).click();
  await page.locator('#nombre').fill('Prueba sin red');
  await marcar('input[name="nicho"][value="mascotas"]');
  await page.locator('input[name="etapa"]').nth(0).locator('xpath=ancestor::label[1]').click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.waitForURL(/preguntas\/B1/);
  await textarea('Prueba sin conexión');
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await page.goto(page.url().replace(/preguntas\/.*/, 'diagnostico'));
  await page.getByRole('heading', { level: 1, name: 'Diagnóstico' }).waitFor();
  ok('Sin conexión: se crea otra marca, se responde y se ve el diagnóstico');
  await page.reload();
  await page.getByRole('heading', { level: 1, name: 'Diagnóstico' }).waitFor();
  ok('Sin conexión: recargar en el diagnóstico conserva todo');

  // 7. Modo Estudio: puntajes en vivo al lado de la pregunta (todavía sin conexión)
  await page.getByRole('button', { name: 'Pasar a modo Estudio' }).click();
  await page.goto(page.url().replace(/diagnostico.*/, 'preguntas/B1'));
  await main.getByText('Puntajes en vivo').first().waitFor();
  ok('Modo Estudio: el panel de puntajes en vivo aparece junto a la pregunta');
  await foto('08-estudio');

  // 8. Ajustes: ocultar Pasión la quita del radar
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await page.getByLabel('Mostrar la dimensión Pasión').uncheck();
  await page.goBack();
  await page.goto(page.url().replace(/preguntas.*/, 'diagnostico'));
  const sinPasion = await main.getByRole('img', { name: /Radar de personalidad/ }).getAttribute('aria-label');
  if (/Pasión/.test(sinPasion)) throw new Error('Pasión sigue en el radar');
  ok('Ajustes: al ocultar Pasión desaparece del radar');

  // 9. Eliminar con confirmación en la tarjeta (Cancelar no borra; «Sí, eliminar» sí)
  await page.goto(BASE);
  await page.getByRole('button', { name: 'Más acciones para Prueba sin red' }).click();
  await page.getByRole('button', { name: 'Eliminar Prueba sin red' }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await main.getByRole('heading', { name: 'Prueba sin red' }).waitFor();
  await page.getByRole('button', { name: 'Eliminar Prueba sin red' }).click();
  await page.getByRole('button', { name: 'Sí, eliminar' }).click();
  await main.getByRole('heading', { name: 'Prueba sin red' }).waitFor({ state: 'detached' });
  ok('Eliminar pide confirmación en la tarjeta; Cancelar no borra');

  // 10. Importar el JSON exportado: entra como copia y abre su diagnóstico
  await main.locator('input[type="file"]').setInputFiles(rutaJson);
  await page.getByRole('heading', { level: 1, name: 'Diagnóstico' }).waitFor();
  await page.goto(BASE);
  const copias = await main.getByRole('heading', { name: /Café La Montaña/ }).count();
  if (copias !== 2) throw new Error(`Se esperaban 2 tarjetas de Café La Montaña y hay ${copias}`);
  await main.getByText('Etiqueta: Copia importada').waitFor();
  ok('Importar el JSON crea una copia con etiqueta (sin cambiar el nombre de la marca) y abre su diagnóstico');

  // 10b. Biblioteca: buscar sin tildes, duplicar, etiquetar, archivar y comparar (Fase 3)
  const tarjetasCafe = () => main.getByRole('heading', { level: 3, name: 'Café La Montaña' }).count();
  const buscar = main.getByRole('searchbox', { name: 'Buscar' });
  await buscar.fill('montana');
  await main.getByText('2 de 2 proyectos').waitFor();
  await buscar.fill('zzz');
  await main.getByText(/Ningún proyecto coincide/).waitFor();
  await main.getByRole('button', { name: 'Quitar filtros' }).click();
  await main.getByText('2 de 2 proyectos').waitFor();
  ok('Biblioteca: la búsqueda ignora tildes y avisa cuando nada coincide');
  await main.getByRole('button', { name: 'Más acciones para Café La Montaña' }).first().click();
  await main.getByRole('button', { name: 'Duplicar' }).click();
  await main.getByText(/Se creó una copia de «Café La Montaña» con la etiqueta «Copia/).waitFor();
  if ((await tarjetasCafe()) !== 3) throw new Error('Duplicar no agregó la tarjeta');
  await main.getByRole('button', { name: 'Más acciones para Café La Montaña' }).first().click();
  await main.getByRole('button', { name: 'Cambiar etiqueta' }).click();
  await main.getByLabel('Etiqueta', { exact: true }).fill('Dirección cálida');
  await main.getByRole('button', { name: 'Guardar' }).click();
  await main.getByText('Etiqueta: Dirección cálida').waitFor();
  ok('Biblioteca: duplicar conserva el nombre de la marca y la etiqueta se cambia en la tarjeta');
  await main.locator('li', { hasText: 'Etiqueta: Copia importada' }).getByRole('button', { name: /^Más acciones/ }).click();
  await main.getByRole('button', { name: 'Archivar' }).click();
  await main.getByText(/quedó archivado/).waitFor();
  if ((await tarjetasCafe()) !== 2) throw new Error('El archivado sigue en la lista');
  await main.getByRole('button', { name: 'Ver archivados (1)' }).click();
  await main.getByRole('heading', { name: 'Proyectos archivados' }).waitFor();
  if ((await tarjetasCafe()) !== 1) throw new Error('La vista de archivados no muestra el archivado');
  await main.getByRole('button', { name: /^Más acciones/ }).click();
  await main.getByRole('button', { name: 'Sacar del archivo' }).click();
  await main.getByText('No hay proyectos archivados.').waitFor();
  await main.getByRole('button', { name: 'Volver a los proyectos activos' }).click();
  if ((await tarjetasCafe()) !== 3) throw new Error('Al sacarlo del archivo no volvió a la lista');
  ok('Biblioteca: archivar lo saca de la lista, se ve en «Ver archivados» y vuelve al sacarlo del archivo');
  const botonesComparar = main.getByRole('button', { name: 'Comparar Café La Montaña' });
  await botonesComparar.nth(0).click();
  await main.getByText(/(Elige|Elija) al menos otra marca/).waitFor();
  await botonesComparar.nth(1).click();
  if ((await botonesComparar.nth(0).getAttribute('aria-pressed')) !== 'true') throw new Error('El botón Comparar no queda presionado');
  await foto('10-biblioteca');
  await main.getByRole('link', { name: 'Ver comparación' }).click();
  await main.getByRole('heading', { level: 1, name: 'Comparar marcas' }).waitFor();
  await main.getByRole('img', { name: /^Radar con la personalidad de Café La Montaña/ }).waitFor();
  const columnasCmp = await main.getByRole('link', { name: /^Abrir el kit de/ }).count();
  const solidezCmp = await main.getByText(/^Índice de solidez: \d de 9$/).count();
  const filasCmp = await main.locator('tbody tr').count();
  if (columnasCmp !== 2 || solidezCmp !== 2 || filasCmp < 5) throw new Error(`Comparación incompleta: ${columnasCmp} columnas, ${solidezCmp} índices, ${filasCmp} filas`);
  await foto('11-comparar');
  ok(`Comparar: dos marcas lado a lado con radar, tabla de ${filasCmp} dimensiones, colores, letras, voz e índice`);

  // 10c. Respaldo completo: descargar, borrar un proyecto y restaurarlo; los datos quedan en IndexedDB
  await page.goto(BASE);
  await main.getByRole('heading', { name: 'Respaldo' }).waitFor();
  const respaldo = await bajar('Descargar respaldo completo');
  const datosRespaldo = JSON.parse(readFileSync(respaldo.ruta, 'utf8'));
  if (datosRespaldo.tipo !== 'respaldo' || datosRespaldo.proyectos.length !== 3 || !datosRespaldo.ajustes) throw new Error('El respaldo no trae los 3 proyectos y los ajustes');
  await main.getByText(/^Último respaldo:/).waitFor();
  await main.locator('li', { hasText: 'Etiqueta: Dirección cálida' }).getByRole('button', { name: /^Más acciones/ }).click();
  await main.getByRole('button', { name: 'Eliminar Café La Montaña' }).click();
  await main.getByRole('button', { name: 'Sí, eliminar' }).click();
  await main.getByText('Etiqueta: Dirección cálida').waitFor({ state: 'detached' });
  await main.locator('input[type="file"]').setInputFiles(respaldo.ruta);
  await main.getByText('Respaldo restaurado. Nuevos: 1 · Actualizados: 0 · Sin cambios: 2.').waitFor();
  await main.getByText('Etiqueta: Dirección cálida').waitFor();
  ok(`Respaldo: ${respaldo.archivo} trae los 3 proyectos y los ajustes; restaurarlo devuelve el borrado sin duplicar los demás`);
  await page.reload();
  await main.getByText('Etiqueta: Dirección cálida').waitFor();
  const enLocal = await page.evaluate(() => localStorage.getItem('brujula-de-marca'));
  if (enLocal) throw new Error('Los proyectos siguen en localStorage en vez de IndexedDB');
  ok('Los proyectos se guardan en IndexedDB y siguen ahí al recargar');

  // 10d. Calibración (Fase 3): cambiar un valor, verlo en la vista previa, exportar, volver, importar y volver todo
  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await main.getByRole('link', { name: 'Abrir la calibración' }).click();
  await main.getByRole('heading', { level: 1, name: 'Calibración de los motores' }).waitFor();
  await main.getByText('Todos los valores están en su valor inicial.').first().waitFor();
  await main.getByText('Con la calibración actual, este proyecto queda igual.').waitFor();
  const aspecto = (id) => main.locator(`[data-aspecto="${id}"]`);
  await main.locator('summary', { hasText: 'Punto objetivo del mapa de color' }).click();
  const partida = main.getByLabel('Intensidad de partida de las escalas');
  await partida.fill('2');
  await main.getByRole('alert').filter({ hasText: /(Escribe|Escriba) un número entre 0 y 1\./ }).waitFor();
  if ((await partida.getAttribute('aria-invalid')) !== 'true') throw new Error('El valor fuera de rango no queda marcado');
  await partida.fill('0,9');
  await main.getByRole('button', { name: 'Volver a 0,5: Intensidad de partida de las escalas' }).waitFor();
  await main.getByText('Valores calibrados: 1').first().waitFor();
  await main.locator('summary', { hasText: 'Calibrados: 1' }).waitFor();
  if ((await aspecto('punto').getAttribute('data-cambio')) !== 'si') throw new Error('La vista previa no marca el cambio del punto objetivo');
  await aspecto('punto').getByText('Cambió').waitFor();
  await aspecto('punto').getByText('Con los valores iniciales').waitFor();
  ok('Calibración: un valor fuera de rango avisa con texto; uno válido queda calibrado y la vista previa marca qué cambió');
  await main.locator('summary', { hasText: 'Efectos de las respuestas' }).click();
  await main.getByLabel('Pregunta', { exact: true }).selectOption('E2');
  await main.getByLabel('Respuesta', { exact: true }).selectOption({ label: 'Divertida (escala Seria–Divertida)' });
  const camposEfecto = await main.locator('[data-grupo="efectos"] input[data-clave^="efecto.E2.divertida."]').count();
  if (camposEfecto < 5) throw new Error(`Los efectos de E2 muestran ${camposEfecto} campos`);
  await foto('16-calibracion');
  const cal = await bajar('Exportar calibración');
  const datosCal = JSON.parse(readFileSync(cal.ruta, 'utf8'));
  if (datosCal.tipo !== 'calibracion' || JSON.stringify(datosCal.valores) !== '{"objetivo.cromaPartida":0.9}') throw new Error(`Calibración exportada inesperada: ${JSON.stringify(datosCal.valores)}`);
  await main.getByRole('button', { name: 'Volver a 0,5: Intensidad de partida de las escalas' }).click();
  await main.getByText('Con la calibración actual, este proyecto queda igual.').waitFor();
  if ((await partida.inputValue()) !== '0,5') throw new Error('Al volver, el campo no muestra el valor inicial');
  ok(`Calibración: se exporta (${cal.archivo}) y «Volver a…» deja el valor inicial`);
  await page.goto(BASE);
  await main.locator('input[type="file"]').setInputFiles(cal.ruta);
  await main.getByRole('heading', { level: 1, name: 'Calibración de los motores' }).waitFor();
  await main.getByRole('heading', { name: 'Calibración del archivo' }).waitFor();
  await main.getByRole('button', { name: 'Aplicar la calibración del archivo' }).click();
  await main.getByText('Valores calibrados: 1').first().waitFor();
  if ((await aspecto('punto').getAttribute('data-cambio')) !== 'si') throw new Error('La calibración importada no cambia la vista previa');
  await page.reload();
  await main.getByText('Valores calibrados: 1').first().waitFor();
  if (await main.getByRole('heading', { name: 'Calibración del archivo' }).count()) throw new Error('Al recargar vuelve a ofrecer el archivo importado');
  await main.getByRole('button', { name: 'Volver todo a los valores iniciales' }).click();
  await main.getByRole('button', { name: 'Sí, volver todo' }).click();
  await main.getByText('Todos los valores volvieron a su valor inicial.').waitFor();
  await main.getByText('Con la calibración actual, este proyecto queda igual.').waitFor();
  ok('Calibración: el archivo subido en Proyectos se confirma en su pantalla, queda guardado al recargar y «Volver todo» lo deshace');

  // 10e. IA sin conexión: con clave avisa que no hay red; copiar y pegar funciona igual y la respuesta pegada se revisa.
  await page.route('https://api.anthropic.com/**', (route) => route.abort('internetdisconnected'));
  await irAVoz();
  const bio = textoDe('Bio de Instagram');
  await bio.getByRole('button', { name: 'Proponer con IA «Bio de Instagram»' }).click();
  const panel = bio.locator('[data-panel-ia]');
  if (await panel.getByText('Antes del primer pedido').count()) throw new Error('El aviso solo va antes del primer pedido');
  await panel.getByRole('button', { name: `Pedir propuestas a ${modeloIA.nombre}` }).click();
  await panel.getByText('No hubo conexión con Anthropic. Revise la conexión a internet.').waitFor();
  await page.unroute('https://api.anthropic.com/**');
  // Esperado: los pedidos cortados a propósito quedan como requestfailed.
  for (let i = errores.length - 1; i >= 0; i--) if (/^requestfailed: https:\/\/api\.anthropic\.com\//.test(errores[i])) errores.splice(i, 1);
  ok('IA sin conexión: con clave, el pedido termina con un aviso de conexión (no se queda esperando)');
  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await main.getByLabel(/^Copiar el pedido y pegar la respuesta/).check();
  if (await main.getByLabel('Clave de la API de Anthropic').count()) throw new Error('Con copiar y pegar no se pide la clave');
  await irAVoz();
  await bio.getByRole('button', { name: 'Proponer con IA «Bio de Instagram»' }).click();
  await panel.getByText('Ver el pedido completo').click();
  const pedidoCopiar = await panel.getByLabel('Pedido para copiar').inputValue();
  if (!pedidoCopiar.includes('Café La Montaña') || !pedidoCopiar.includes('150')) throw new Error(`El pedido para copiar no trae la marca o el largo:\n${pedidoCopiar}`);
  await panel.getByRole('button', { name: 'Revisar la respuesta' }).click();
  await panel.getByText('Pegue primero la respuesta del asistente.').waitFor();
  const opcionesIA = [
    'Café de finca, tostado para vos cada semana.',
    'Escríbenos y te contamos todo del café de la finca.',
    'Desde hace 37 años, el mejor café de la región.',
    'Café de finca '.repeat(12).trim(),
  ];
  await panel.getByLabel('Respuesta del asistente').fill('```json\n' + JSON.stringify({ opciones: opcionesIA }) + '\n```');
  await panel.getByRole('button', { name: 'Revisar la respuesta' }).click();
  await panel.getByText('Versión de plantilla').waitFor();
  const propuestasIA = panel.locator('[data-propuesta]');
  if (await propuestasIA.count() !== 4) throw new Error(`Deben leerse cuatro propuestas: ${await propuestasIA.count()}`);
  const revisadas = await propuestasIA.evaluateAll((ns) => ns.map((n) => n.getAttribute('data-revisada')).join(','));
  if (revisadas !== 'si,no,no,no') throw new Error(`La revisión no marca bien las propuestas: ${revisadas}`);
  await propuestasIA.nth(1).getByText('Mezcla el trato: «Escríbenos» no es del trato de la marca (vos).').waitFor();
  await propuestasIA.nth(2).getByText('Trae una cifra que no está en las respuestas: «37».').waitFor();
  await propuestasIA.nth(2).getByText('Promete algo que no está en las respuestas: «el mejor».').waitFor();
  await propuestasIA.nth(3).getByText(/^Tiene \d+ caracteres; el máximo es 150\.$/).waitFor();
  if (await propuestasIA.nth(1).getByRole('button', { name: /^Usar este texto/ }).count()) throw new Error('Una propuesta con problemas no se puede usar tal cual');
  await foto('17-ia');
  await bio.screenshot({ path: `${capturas}17-ia-panel.png` });
  await propuestasIA.nth(1).getByRole('button', { name: 'Editar antes de usar (Opción 2)' }).click();
  if ((await bio.getByLabel('Texto de «Bio de Instagram»').inputValue()) !== opcionesIA[1]) throw new Error('«Editar antes de usar» no abre el editor con la propuesta');
  await bio.getByRole('button', { name: 'Cancelar' }).click();
  ok('IA con copiar y pegar (sin red): la respuesta pegada se revisa al lado de la plantilla (trato, cifra, promesa y largo) y una con problemas solo se puede editar');
  await bio.getByRole('button', { name: 'Proponer con IA «Bio de Instagram»' }).click();
  await panel.getByLabel('Respuesta del asistente').fill(opcionesIA.join('\n'));
  await panel.getByRole('button', { name: 'Revisar la respuesta' }).click();
  await panel.getByRole('button', { name: 'Usar este texto (Opción 1)' }).click();
  await bio.getByText(opcionesIA[0]).waitFor();
  ok('IA: «Usar este texto» guarda solo la propuesta aceptada, y la plantilla sigue a mano');

  // Ideas de nombre (A1 «Aún no tiene nombre»): solo sin nombre; la revisión marca el parecido con la competencia de D1.
  if (await main.locator('[data-ideas-nombre]').count()) throw new Error('Con nombre no se ofrecen ideas de nombre');
  await page.getByRole('link', { name: /Configuración$/ }).first().click();
  await main.getByLabel('Aún no tiene nombre').check();
  await main.getByRole('button', { name: 'Guardar cambios' }).click();
  await page.getByRole('link', { name: /Tipografía y voz/ }).first().click();
  const ideas = main.locator('[data-ideas-nombre]');
  await ideas.getByRole('link', { name: 'SIC: ruta para el registro de marcas' }).waitFor();
  await ideas.getByRole('button', { name: 'Proponer nombres con IA' }).click();
  const nombresIA = ['Cumbre Alta', 'Juan Valdez', 'Café de la Montaña Andina'];
  await ideas.getByLabel('Respuesta del asistente').fill(JSON.stringify({ opciones: nombresIA }));
  await ideas.getByRole('button', { name: 'Revisar la respuesta' }).click();
  await ideas.getByText('La app no inventa nombres con plantillas: estas ideas vienen solo de la IA.').waitFor();
  const propNombre = ideas.locator('[data-propuesta]');
  const revNombres = await propNombre.evaluateAll((ns) => ns.map((n) => n.getAttribute('data-revisada')).join(','));
  if (revNombres !== 'si,no,no') throw new Error(`La revisión de nombres no marca bien: ${revNombres}`);
  await propNombre.nth(1).getByText('Se parece al nombre de un competidor: «Café Juan Valdez».').waitFor();
  await propNombre.nth(2).getByText('Tiene 5 palabras; el máximo es 3.').waitFor();
  if (await ideas.getByRole('button', { name: /^Editar antes de usar/ }).count()) throw new Error('Los nombres no tienen editor aquí');
  await ideas.screenshot({ path: `${capturas}19-ideas-nombre.png` });
  await ideas.getByRole('button', { name: 'Usar este nombre (Opción 1)' }).click();
  await ideas.getByText('Nombre guardado: «Cumbre Alta».').waitFor();
  await page.getByText('Cumbre Alta').first().waitFor();
  await ideas.getByRole('link', { name: 'Cambiarlo en Configuración' }).click();
  if ((await page.locator('#nombre').inputValue()) !== 'Cumbre Alta') throw new Error('El nombre elegido no quedó en Configuración');
  ok('IA: ideas de nombre solo para la marca sin nombre; marca el parecido con la competencia y el largo, y el nombre elegido queda en A1');
  await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
  await main.getByLabel(/^Con mi clave de Anthropic/).check();
  await main.getByRole('button', { name: 'Borrar la clave' }).click();
  await main.getByLabel('Clave de la API de Anthropic').waitFor();
  if (await page.evaluate(() => localStorage.getItem('brujula-de-marca:clave-anthropic'))) throw new Error('«Borrar la clave» no la borra');
  ok('IA: la clave se guarda aparte, solo en este navegador, y se borra desde Ajustes');

  // 11. Modo oscuro (captura de control)
  await page.getByRole('button', { name: /Cambiar apariencia/ }).click();
  await page.getByRole('button', { name: /Cambiar apariencia/ }).click();
  await foto('07-diagnostico-oscuro');

  await navegador.close();
}

try {
  await principal();
  const reales = errores.filter((e) => !/Failed to load resource/.test(e));
  if (reales.length) { console.error('\nErrores en la consola del navegador:\n' + reales.join('\n')); process.exitCode = 1; }
  else console.log(`\nRecorrido completo: ${pasos.length} comprobaciones, sin errores en consola. Capturas en tests/e2e/capturas/`);
} catch (e) {
  console.error('\n✗ Falló:', e.message);
  await globalThis.__pagina?.screenshot({ path: `${capturas}error.png`, fullPage: true }).catch(() => {});
  if (errores.length) console.error(errores.join('\n'));
  process.exitCode = 1;
} finally {
  await navegador?.close().catch(() => {});
  servidor.kill();
}
