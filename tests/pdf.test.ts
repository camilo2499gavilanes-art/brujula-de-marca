// Manual en PDF (criterio 7), brief de logo y brand board: secciones, páginas, pie del consultor y marcas de supuesto/pendiente.
import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderToBuffer } from '@react-pdf/renderer';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { fuentePorNombre } from '../src/data';
import { datosBrief, datosManual, type DatosManual } from '../src/features/export/manual';
import { HELVETICA, type FuentesPdf } from '../src/features/export/pdf/comunes';
import { documentoBoard, documentoBrief, documentoManual, prepararFuentes } from '../src/features/export/pdf/generar';
import { limpiar } from '../src/features/export/pdf/texto';
import { useApp, type DatosNuevoProyecto } from '../src/store/store';
import { analizar } from '../src/store/useAnalisis';

const base: DatosNuevoProyecto = { nombre: 'Sazón de la Abuela', sinNombre: false, nicho: 'restaurantes', modo: 'guiado', duracion: 'expres', tratoInterfaz: 'tu' };
const crear = (d: Partial<DatosNuevoProyecto> = {}) => useApp.getState().crearProyecto({ ...base, ...d });
const responder = (id: string, respuestas: Record<string, unknown>) => { for (const [k, v] of Object.entries(respuestas)) useApp.getState().responder(id, k, v); };

/** Las 20 preguntas ★ del modo Exprés (A1 a A3 salen de la configuración). */
const ESTRELLAS: Record<string, unknown> = {
  B1: 'Existimos para que almorzar fuera de casa se sienta como comer donde la abuela.',
  B3: 'Comer rico y casero entre semana sin gastar mucha plata.',
  B4: 'El sancocho de los viernes.',
  B5: { cercania: 'Saludamos por el nombre', calidad: 'Mercado fresco', tradicion: 'Recetas de la abuela' },
  C1: { rangos: ['r25_34', 'r35_44'], texto: 'Oficinistas del barrio San Fernando.' },
  C3: 'Un almuerzo rico y rápido.',
  D1: { competidores: [{ nombre: 'Corrientazo Central', bien: 'precio', mal: 'demora' }] },
  D3: { encajar_destacar: 5 },
  D4: { categoria: 'almuerzos', diferencia: 'cocina con recetas de las abuelas del Valle', pruebas: { 'Corrientazo Central': false } },
  D6: 'similar',
  E2: { seria_divertida: 5, clasica_moderna: 3, tranquila_energica: 4, cercana_exclusiva: 2, minimalista_expresiva: 4, racional_emocional: 6, delicada_robusta: 4, local_global: 2 },
  E3: { si: ['cercana', 'calida', 'honesta'], no: ['lujosa', 'fria', 'rebelde'] },
  E4: { principal: 'cuidador', secundario: 'persona_comun' },
  F1: ['calidez', 'confianza'],
  F2: ['frio', 'barato'],
  F4: { encanta: ['#2E7D32'], vetados: ['#1565C0'] },
  G1: 'tu',
};

/** El resto de las 41 preguntas, para el modo Completo. */
const RESTO: Record<string, unknown> = {
  A4: ['barrio', 'ciudad'],
  B2: 'Empezamos vendiendo almuerzos a los vecinos desde la ventana de la casa.',
  B6: 'Ser el almuerzo de referencia del sur de Cali en cinco años.',
  C2: ['familia', 'ahorro', 'comodidad'],
  C4: 'Que la comida llegue fría o que no sea casera de verdad.',
  C5: ['instagram', 'whatsapp', 'google_maps'],
  C6: 'Crepes & Waffles y Juan Valdez.',
  C7: 'misma',
  D2: { colores: ['#E53935', '#FFC107'] },
  D5: ['Diez años en el barrio', 'Mercado fresco cada mañana'],
  E1: 'Llega puntual, con delantal limpio, saluda a todos por el nombre y habla sin afán.',
  F3: { madera_metal: 'izquierda', kraft_brillante: 'izquierda', vela_oficina: 'izquierda', mano_geometrica: 'izquierda' },
  F5: { chips: ['valle', 'salsa'], texto: 'Cocina del Valle del Cauca.' },
  G2: { seria_humor: 5, formal_casual: 5, respetuosa_irreverente: 3, sobria_entusiasta: 5 },
  G3: '¡Hola, vecino! ¿Qué te provoca hoy? 😊',
  G4: { si: ['vecino', 'casero'], no: ['barato'] },
  H1: ['redes', 'local', 'empaque'],
  H2: ['canva', 'imprenta', 'bordado'],
  H3: ['redes'],
  I1: ['reconocen', 'clientes_nuevos'],
};

const LARGO = (s: string) => `${s} ${'Con ingredientes del mercado de la galería, sazón de leña y atención de la casa. '.repeat(10)}`.trim();

function proyecto(d: Partial<DatosNuevoProyecto>, respuestas: Record<string, unknown>) {
  const id = crear(d);
  responder(id, respuestas);
  return useApp.getState().proyectos[id];
}

function manual(d: Partial<DatosNuevoProyecto>, respuestas: Record<string, unknown>, consultor = 'Estudio Brújula'): DatosManual {
  const p = proyecto(d, respuestas);
  return datosManual({ proyecto: p, analisis: analizar(p), consultor, mostrarPasion: true, fecha: '14 de diciembre de 2026' });
}

async function leer(doc: Parameters<typeof renderToBuffer>[0]) {
  const buf = await renderToBuffer(doc);
  const pdf = await getDocument({ data: new Uint8Array(buf), useSystemFonts: false, standardFontDataUrl: `${process.cwd()}/node_modules/pdfjs-dist/standard_fonts/` }).promise;
  const paginas: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const c = await (await pdf.getPage(i)).getTextContent();
    paginas.push(c.items.map((x) => ('str' in x ? x.str : '')).join(' ').replace(/\s+/g, ' '));
  }
  return { paginas, texto: paginas.join(' \n ') };
}
type Doc = Parameters<typeof renderToBuffer>[0];

/** Archivos WOFF desde node_modules, como en el navegador pero por ruta de disco. */
const DESDE_DISCO = {
  archivo: (nombre: string, peso: number) => {
    const paquete = fuentePorNombre.get(nombre)?.paquete;
    return paquete ? `${process.cwd()}/node_modules/@fontsource/${paquete}/files/${paquete}-latin-${peso}-normal.woff` : undefined;
  },
  comprobar: async (src: string) => existsSync(src),
};

const TU_EN_USTED = /(^|[^\p{L}])(tú|tus|te|ti|quieres|puedes|tienes|revísalos|completes|vuelve|exporta|registra|compra|abre|resuelve|verifica|elegiste)(?=[^\p{L}]|$)/iu;

describe('datos del manual', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('en Exprés marca los supuestos del sector y lo que falta, y los lista al final', () => {
    const d = manual({}, ESTRELLAS);
    const publico = d.secciones.publico.lineas;
    expect(publico[1].marca, 'C2 sale del supuesto del nicho').toBe('supuesto');
    expect(publico[3].marca, 'C4 no tiene supuesto: queda pendiente').toBe('pendiente');
    expect(d.nota).toMatch(/supuestos del sector/);
    expect(d.secciones.pendientes).toBeDefined();
    expect(d.secciones.pendientes!.supuestos.length).toBeGreaterThan(0);
    expect(d.secciones.pendientes!.faltan.map((x) => x.texto)).toEqual(expect.arrayContaining([expect.stringMatching(/^B6 · /)]));
    expect(d.contenido).toHaveLength(13);
  });

  it('con todo respondido no hay notas ni página de pendientes', () => {
    const d = manual({ duracion: 'completo' }, { ...ESTRELLAS, ...RESTO });
    expect(d.nota).toBeUndefined();
    expect(d.secciones.pendientes).toBeUndefined();
    expect(d.contenido).toHaveLength(12);
    const marcas = JSON.stringify(d.secciones).match(/"marca":"(supuesto|pendiente)"/g);
    expect(marcas).toBeNull();
    expect(d.secciones.plataforma.lineas.map((l) => l.etiqueta)).toEqual(['Propósito', 'Misión', 'Visión', 'Valores', undefined, undefined]);
  });

  it('en usted, los textos del manual no tutean', () => {
    const d = manual({ tratoInterfaz: 'usted' }, { ...ESTRELLAS, G1: 'usted' });
    const propios = [d.nota, d.secciones.pendientes?.intro, d.secciones.solidez.intro, ...d.secciones.tipografia.reglas, ...d.secciones.pasos.pasos.map((x) => x.texto), d.secciones.paleta.nota];
    for (const x of propios) expect(TU_EN_USTED.test(x ?? ''), x).toBe(false);
  });

  it('limpia emojis y símbolos que las fuentes de marca no traen', () => {
    expect(limpiar('¡Hola, vecino! 😊 ¿Qué te provoca?')).toBe('¡Hola, vecino! ¿Qué te provoca?');
    expect(limpiar('Clásica ↔ Moderna · “sí” — 4.5:1 ≥ 3')).toBe('Clásica - Moderna · “sí” — 4.5:1 >= 3');
    expect(limpiar('Ñandú, pingüino, acción, 1920 × 1080')).toBe('Ñandú, pingüino, acción, 1920 × 1080');
  });
});

describe('manual en PDF (criterio 7)', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('Exprés: de 10 a 14 páginas, todas las secciones, pie del consultor y marcas', async () => {
    const d = manual({}, ESTRELLAS);
    const { paginas, texto } = await leer(documentoManual(d, HELVETICA) as Doc);
    expect(paginas.length).toBeGreaterThanOrEqual(10);
    expect(paginas.length).toBeLessThanOrEqual(14);
    for (const titulo of d.contenido) expect(texto, titulo).toContain(titulo);
    for (const [i, p] of paginas.entries()) {
      expect(p, `pie de la página ${i + 1}`).toContain('Estudio Brújula');
      expect(p).toContain(`Página ${i + 1} de ${paginas.length}`);
    }
    expect(texto).toContain('Sazón de la Abuela');
    expect(texto).toContain('SUPUESTO');
    expect(texto).toContain('PENDIENTE');
    expect(texto).toContain('#' + d.colores.principal.slice(1).toUpperCase());
  });

  it('Completo con las letras de la marca: sin marcas y dentro de 10 a 14 páginas', async () => {
    const p = proyecto({ duracion: 'completo' }, { ...ESTRELLAS, ...RESTO });
    const a = analizar(p);
    const { fuentes, respaldo } = await prepararFuentes(a.tipografia.activo, DESDE_DISCO);
    expect(respaldo).toBe(false);
    expect(fuentes.titulos).toBe(a.tipografia.activo.titulos);
    const d = datosManual({ proyecto: p, analisis: a, consultor: '', mostrarPasion: false, fecha: '14 de diciembre de 2026' });
    const { paginas, texto } = await leer(documentoManual(d, fuentes) as Doc);
    expect(paginas.length).toBeGreaterThanOrEqual(10);
    expect(paginas.length).toBeLessThanOrEqual(14);
    expect(texto).not.toContain('SUPUESTO');
    expect(texto).toContain('Brújula de Marca');
    expect(texto).toContain('Ser el almuerzo de referencia');
    expect(texto, 'sin el emoji de G3').not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('con respuestas muy largas no pasa de 14 páginas', async () => {
    const largas = Object.fromEntries(Object.entries({ ...ESTRELLAS, ...RESTO }).map(([k, v]) => [k, typeof v === 'string' ? LARGO(v) : v]));
    const d = manual({ duracion: 'completo', nombre: 'Panadería y Pastelería Tradicional San José de las Abuelas' }, largas);
    const { paginas } = await leer(documentoManual(d, HELVETICA) as Doc);
    expect(paginas.length).toBeLessThanOrEqual(14);
  });

  it('si una fuente no se puede leer, usa Helvetica y lo avisa', async () => {
    const { fuentes, respaldo } = await prepararFuentes({ titulos: 'Lora', texto: 'Karla' }, { archivo: () => 'no-existe.woff', comprobar: async () => false });
    expect(respaldo).toBe(true);
    expect(fuentes).toEqual<FuentesPdf>(HELVETICA);
  });
});

describe('brief de logo y brand board en PDF', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('el brief cabe en una página y trae el aviso de la SIC', async () => {
    const p = proyecto({ duracion: 'completo' }, { ...ESTRELLAS, ...RESTO });
    const d = datosBrief({ proyecto: p, analisis: analizar(p), consultor: 'Estudio Brújula', fecha: '14 de diciembre de 2026' });
    const { paginas, texto } = await leer(documentoBrief(d, HELVETICA) as Doc);
    expect(paginas).toHaveLength(1);
    expect(texto).toContain('Brief de logo · Sazón de la Abuela');
    expect(texto).toContain('sedeelectronica.sic.gov.co');
    expect(texto).toContain('Estudio Brújula');
    for (const s of Object.values(d.secciones).filter((x) => x !== d.secciones.aviso)) expect(texto.toUpperCase(), s).toContain(s.toUpperCase());
  });

  it('el brief con respuestas largas sigue en una página', async () => {
    const largas = Object.fromEntries(Object.entries({ ...ESTRELLAS, ...RESTO }).map(([k, v]) => [k, typeof v === 'string' ? LARGO(v) : v]));
    const p = proyecto({ duracion: 'completo' }, largas);
    const d = datosBrief({ proyecto: p, analisis: analizar(p), consultor: 'Estudio Brújula', fecha: '14 de diciembre de 2026' });
    const { paginas } = await leer(documentoBrief(d, HELVETICA) as Doc);
    expect(paginas).toHaveLength(1);
  });

  it('el board es una página de 16:9 con la imagen', async () => {
    // PNG de 1 × 1 px.
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const buf = await renderToBuffer(documentoBoard(png, 'Brand board · Sazón', 'Estudio Brújula') as Doc);
    const pdf = await getDocument({ data: new Uint8Array(buf) }).promise;
    expect(pdf.numPages).toBe(1);
    const vista = (await pdf.getPage(1)).getViewport({ scale: 1 });
    expect([vista.width, vista.height]).toEqual([960, 540]);
  });
});
