// Motor del kit: índice de solidez, próximos pasos, indicadores, brief de logo, prompts y tokens.
import { beforeEach, describe, expect, it } from 'vitest';
import { defineConfig, parse } from '@terrazzo/parser';
import { KIT, NICHOS, PALETAS, preguntaPorId } from '../src/data';
import { deltaEOK } from '../src/engine/colorUtil';
import { generarTokens, paletaLegible, promptsLogo, tipoDeLogo } from '../src/engine/kit';
import { useApp } from '../src/store/store';
import { analizar } from '../src/store/useAnalisis';
import type { DatosNuevoProyecto } from '../src/store/store';

const base: DatosNuevoProyecto = { nombre: 'Sazón de la 5', sinNombre: false, nicho: 'restaurantes', modo: 'guiado', duracion: 'completo', tratoInterfaz: 'tu' };
const crear = (d: Partial<DatosNuevoProyecto> = {}) => useApp.getState().crearProyecto({ ...base, ...d });
const proyecto = (id: string) => useApp.getState().proyectos[id];
const kit = (id: string) => analizar(proyecto(id)).kit;
const ideal = (id: string, cual: string) => kit(id).solidez.ideales.find((i) => i.id === cual)!;
const responder = (id: string, respuestas: Record<string, unknown>) => { for (const [k, v] of Object.entries(respuestas)) useApp.getState().responder(id, k, v); };

/** Formas de tú que no pueden aparecer en un texto en usted. */
const TU_EN_USTED = /(^|[^\p{L}])(tú|tu|tus|te|ti|contigo|quieres|puedes|tienes|registra|compra|abre|resuelve|verifica|súbelas|pregunta|prepara|aplica|evita|muestra|busca|revisa|consulta|elegiste)(?=[^\p{L}]|$)/iu;

const COMPLETAS: Record<string, unknown> = {
  B1: 'Existimos para que comer bien en el barrio sea fácil.',
  B2: 'Empezamos vendiendo almuerzos a los vecinos desde la ventana de la casa.',
  B3: 'No encontrar almuerzo casero y rápido cerca del trabajo.',
  B4: 'El sabor de la sopa del día.',
  B5: { cercania: 'Saludamos por el nombre', calidad: 'Mercado fresco cada mañana', tradicion: 'Recetas de la abuela' },
  B6: 'Ser el almuerzo de referencia del sur de Cali en cinco años.',
  C1: { rangos: ['r25_34', 'r35_44'], texto: 'Oficinistas del sur de Cali.' },
  C3: 'Almorzar rico y a tiempo.',
  D1: { competidores: [{ nombre: 'Corrientazo Central', bien: 'precio', mal: 'demora' }] },
  D2: { colores: ['#00A3E0'] },
  D4: { categoria: 'almuerzos', diferencia: 'cocina cada día con recetas de las abuelas del Valle', pruebas: { 'Corrientazo Central': false } },
  D5: ['Diez años en el barrio'],
  E4: { principal: 'cuidador', secundario: 'persona_comun' },
  H1: ['menu', 'redes', 'local'],
  H2: ['canva', 'bordado'],
  H3: ['registro_sic', 'dominio', 'redes'],
  I1: ['reconocen', 'recomendaciones'],
};

describe('índice de solidez', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('revisa los nueve ideales de Wheeler y cada uno dice por qué, sin claves sin traducir', () => {
    const s = kit(crear()).solidez;
    expect(s.total).toBe(9);
    expect(s.ideales.map((i) => i.id)).toEqual(['vision', 'significado', 'autenticidad', 'diferenciacion', 'durabilidad', 'coherencia', 'flexibilidad', 'compromiso', 'valor']);
    for (const i of s.ideales) {
      expect(i.razon.texto, i.id).toMatch(/^(Ya está|Falta)/);
      expect(i.razon.texto, i.id).not.toMatch(/kit\./);
      expect(i.partes.length, i.id).toBeGreaterThan(0);
    }
    expect(s.cumplidos).toBe(s.ideales.filter((i) => i.estado === 'cumplido').length);
  });

  it('todas las partes → cumplido; algunas → en camino; ninguna → pendiente', () => {
    const id = crear();
    expect(ideal(id, 'vision').estado).toBe('pendiente');
    responder(id, { B1: COMPLETAS.B1 });
    const v = ideal(id, 'vision');
    expect(v.estado).toBe('en_camino');
    expect(v.razon.texto).toBe('Ya está: el propósito. Falta: la visión a futuro.');
    expect(v.razon.preguntas).toEqual(['B6']);
    responder(id, { B6: COMPLETAS.B6 });
    expect(ideal(id, 'vision').estado).toBe('cumplido');
  });

  it('con todo respondido y decidido llega a 9 de 9', () => {
    const id = crear();
    responder(id, COMPLETAS);
    // Una propuesta legible y distinta del color de la competencia (D2).
    const propuestas = analizar(proyecto(id)).color.propuestas;
    const buena = propuestas.find((p) => paletaLegible(p) && deltaEOK(p.colores.principal, '#00A3E0') >= 0.1);
    expect(buena).toBeDefined();
    useApp.getState().elegirPropuesta(id, buena!.estrategia);
    const par = analizar(proyecto(id)).tipografia.activo;
    useApp.getState().elegirTipografia(id, par);
    const s = kit(id).solidez;
    expect(s.ideales.filter((i) => i.estado !== 'cumplido').map((i) => `${i.id}: ${i.razon.texto}`)).toEqual([]);
    expect(s.cumplidos).toBe(9);
  });

  it('un supuesto del modo Exprés no cuenta como cumplido', () => {
    const id = crear({ duracion: 'expres' });
    const a = analizar(proyecto(id));
    expect(a.efectivas.H1?.supuesto).toBe(true);
    const flex = a.kit.solidez.ideales.find((i) => i.id === 'flexibilidad')!;
    expect(flex.partes.find((p) => p.id === 'dondeSeVe')?.hecha).toBe(false);
    responder(id, { H1: ['redes'] });
    expect(ideal(id, 'flexibilidad').partes.find((p) => p.id === 'dondeSeVe')?.hecha).toBe(true);
  });

  it('coherencia: una tensión sin decidir la deja pendiente; mantenerla la cumple', () => {
    const id = crear();
    expect(ideal(id, 'coherencia').estado).toBe('cumplido');
    responder(id, { E2: { cercana_exclusiva: 7 }, D6: 'economico' });
    const c = ideal(id, 'coherencia');
    expect(c.estado).toBe('pendiente');
    expect(c.razon.texto).toContain('¿Lujo accesible a propósito?');
    useApp.getState().mantenerContradiccion(id, 'lujo_accesible', true);
    expect(ideal(id, 'coherencia').estado).toBe('cumplido');
  });

  it('diferenciación: la frase no pasa si un competidor podría decirla', () => {
    const id = crear();
    responder(id, { D1: COMPLETAS.D1, D4: { ...(COMPLETAS.D4 as object), pruebas: { 'Corrientazo Central': true } } });
    const d = ideal(id, 'diferenciacion');
    expect(d.partes.find((p) => p.id === 'unicidad')?.hecha).toBe(true);
    expect(d.partes.find((p) => p.id === 'unicidadPropia')?.hecha).toBe(false);
  });

  it('en usted no tutea', () => {
    const id = crear({ tratoInterfaz: 'usted' });
    responder(id, { E2: { cercana_exclusiva: 7 }, D6: 'economico', H2: ['canva', 'bordado'], H1: ['redes'], E4: { principal: 'cuidador' }, B1: COMPLETAS.B1 });
    const k = kit(id);
    const textos = [...k.solidez.ideales.map((i) => i.razon.texto), ...k.pasos.map((p) => p.texto), k.brief.texto];
    expect(textos.filter((x) => TU_EN_USTED.test(x))).toEqual([]);
  });
});

describe('próximos pasos e indicadores', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('salen de H3: registro (con enlace a la SIC), dominio y redes', () => {
    const id = crear();
    responder(id, { H3: ['registro_sic'] });
    const pasos = kit(id).pasos;
    const registro = pasos.find((p) => p.id === 'registro')!;
    expect(registro.hecho).toBe(true);
    expect(registro.enlace?.url).toContain('sic.gov.co');
    expect(registro.texto).toContain('10 años renovables');
    expect(pasos.find((p) => p.id === 'dominio')?.hecho).toBe(false);
    expect(pasos.find((p) => p.id === 'redes')?.hecho).toBe(false);
    expect(pasos.at(-1)?.texto).toBe('Muestra el kit a dos o tres clientes reales: lo que ellos sientan es tu marca.');
  });

  it('suman los del nicho, la producción y las tareas pendientes', () => {
    const id = crear({ nicho: 'alimentos_empacados', duracion: 'expres' });
    responder(id, { H2: ['canva', 'serigrafia'] });
    const a = analizar(proyecto(id));
    const ids = a.kit.pasos.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(['pendientes', 'canva', 'unaTinta', 'puntosContacto', 'errores', 'colombia']));
    expect(a.kit.pasos.find((p) => p.id === 'canva')?.texto).toContain(a.tipografia.activo.titulos);
    expect(a.kit.pasos.find((p) => p.id === 'unaTinta')?.texto).toContain('serigrafía');
    expect(a.kit.pasos.find((p) => p.id === 'colombia')?.texto).toContain('INVIMA');
    expect(a.kit.pasos.find((p) => p.id === 'pendientes')?.ruta).toBe('diagnostico');
  });

  it('indicadores: los del nicho y uno por cada señal de éxito de I1', () => {
    const id = crear();
    responder(id, { I1: ['reconocen', 'alianzas'] });
    const ind = kit(id).indicadores;
    expect(ind.delNicho).toBe('pedidos por canal, reseñas en Google y recompra');
    expect(ind.porSenal.map((x) => x.senal)).toEqual(['Me reconocen', 'Alianzas']);
    expect(ind.porSenal[0].indicador).toBe(KIT.indicadoresI1.reconocen);
    expect(ind.supuesto).toBe(false);
  });

  it('cada señal de éxito de I1 tiene su indicador sugerido', () => {
    for (const o of preguntaPorId.get('I1')!.opciones!) expect((KIT.indicadoresI1 as Record<string, string>)[o.id], o.id).toBeTruthy();
  });
});

describe('brief de logo', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('tipo de marca según el nombre', () => {
    expect(tipoDeLogo('Lúa')).toBe('logotipo');
    expect(tipoDeLogo('Sazón de la 5')).toBe('logotipo');
    expect(tipoDeLogo('Panadería y Pastelería San José')).toBe('monograma');
    expect(tipoDeLogo('Café Montaña')).toBe('simbolo');
    expect(tipoDeLogo('Distribuidoratropical')).toBe('monograma');
    expect(tipoDeLogo('  ')).toBeNull();
  });

  it('trae todo lo que pide el brief y el aviso de la SIC', () => {
    const id = crear();
    responder(id, COMPLETAS);
    const a = analizar(proyecto(id));
    const b = a.kit.brief;
    expect(b.colores.map((c) => c.rol)).toEqual(['principal', 'secundario', 'acento']);
    expect(b.colores[0].hex).toBe(a.color.activa.colores.principal.toUpperCase());
    expect(b.tipografia).toEqual({ titulos: a.tipografia.activo.titulos, texto: a.tipografia.activo.texto });
    expect(b.comunicar.join(' ')).toContain('Existimos para');
    expect(b.aplicaciones).toEqual(['Menú', 'Redes sociales', 'Local o fachada']);
    expect(b.evitar.some((e) => /bordar/.test(e))).toBe(true);
    expect(b.razonesTipo.some((r) => /compacta/.test(r.texto))).toBe(true);
    expect(b.aviso).toMatch(/punto de partida.*SIC.*10 años renovables/);
    for (const s of ['Qué debe comunicar', 'Tipo de marca sugerido', 'Estilo', 'Colores', 'Tipografía de referencia', 'Qué evitar', 'Aplicaciones prioritarias']) {
      expect(b.texto).toContain(s);
    }
    expect(b.texto).toContain(KIT.registroMarca.url);
    expect(b.texto).not.toMatch(/kit\.|color\.rol/);
  });

  it('sin nombre sugiere un símbolo', () => {
    const id = crear({ nombre: '', sinNombre: true });
    const b = kit(id).brief;
    expect(b.tipo).toBe('simbolo');
    expect(b.razonesTipo[0].texto).toContain('aún no tiene nombre');
    expect(b.texto.split('\n')[0]).toBe('Brief de logo · Marca sin nombre');
  });
});

describe('prompts para generadores', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('tres herramientas en español y en inglés, con colores y letras de la marca', () => {
    const id = crear();
    responder(id, { ...COMPLETAS, E3: { si: ['cercana', 'autentica', 'alegre'], no: ['lujosa'] }, F1: ['calidez', 'alegria'], F2: ['barato'] });
    const a = analizar(proyecto(id));
    const prompts = promptsLogo(a.kit.contexto, a.kit.brief);
    expect(prompts.map((p) => `${p.herramienta}-${p.idioma}`)).toEqual(['ideogram-es', 'recraft-es', 'midjourney-es', 'ideogram-en', 'recraft-en', 'midjourney-en']);
    const principal = a.color.activa.colores.principal.toUpperCase();
    for (const p of prompts) {
      expect(p.texto, p.herramienta).toContain(principal);
      expect(p.texto).not.toMatch(/\{\w+\}/);
    }
    const en = prompts.filter((p) => p.idioma === 'en').map((p) => p.texto).join(' ');
    expect(en).toContain('approachable');
    expect(en).toContain('warmth');
    expect(en).toContain('cheap');
    expect(en).toContain('restaurant and prepared food');
    expect(en).not.toMatch(/cercana|calidez|barato/);
    const mj = prompts.find((p) => p.herramienta === 'midjourney' && p.idioma === 'es')!.texto;
    expect(mj).toMatch(/--no .+ --ar 1:1$/);
    expect(prompts.find((p) => p.herramienta === 'ideogram' && p.idioma === 'es')!.texto).toContain('Texto exacto del logo: «Sazón de la 5».');
  });

  it('sin nombre no pide texto en el logo', () => {
    const id = crear({ nombre: '', sinNombre: true });
    const a = analizar(proyecto(id));
    const prompts = promptsLogo(a.kit.contexto, a.kit.brief);
    for (const p of prompts) expect(p.texto).not.toMatch(/«|"|Texto exacto|Exact logo text/);
    expect(prompts[0].texto).toContain('aún no tiene nombre');
  });

  it('las traducciones al inglés cubren todas las opciones que usan los prompts', () => {
    const ing = KIT.ingles;
    for (const o of preguntaPorId.get('E3')!.opciones!) expect((ing.palabras as Record<string, string>)[o.id], o.id).toBeTruthy();
    for (const o of preguntaPorId.get('F1')!.opciones!) expect((ing.emociones as Record<string, string>)[o.id], o.id).toBeTruthy();
    for (const o of preguntaPorId.get('F2')!.opciones!) expect((ing.evitar as Record<string, string>)[o.id], o.id).toBeTruthy();
    for (const d of preguntaPorId.get('E2')!.deslizadores!) {
      expect((ing.polos as Record<string, string>)[d.izquierda.id], d.izquierda.id).toBeTruthy();
      expect((ing.polos as Record<string, string>)[d.derecha.id], d.derecha.id).toBeTruthy();
    }
    for (const n of NICHOS) expect((ing.nichos as Record<string, string>)[n.id], n.id).toBeTruthy();
    for (const f of PALETAS) expect((ing.caracter as Record<string, string>)[f.id], f.id).toBeTruthy();
  });
});

describe('tokens de diseño', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  const tokens = (id: string) => { const a = analizar(proyecto(id)); return { a, archivos: generarTokens(a.kit.contexto, '2026-12-14') }; };

  it('CSS: colores con escala de 50 a 900 y tono para letras, letras y tamaños', () => {
    const { a, archivos } = tokens(crear());
    const css = archivos.find((x) => x.id === 'css')!;
    expect(css.archivo).toBe('sazon-de-la-5-tokens.css');
    const p = a.color.activa;
    expect(css.contenido).toContain(`--color-principal: ${p.colores.principal.toLowerCase()};`);
    for (const paso of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]) expect(css.contenido).toContain(`--color-principal-${paso}: `);
    for (const rol of ['secundario', 'acento', 'neutro-oscuro', 'neutro-claro']) expect(css.contenido).toContain(`--color-${rol}: `);
    for (const [rol, tono] of Object.entries(p.tonosTexto)) expect(css.contenido).toContain(`--color-${rol}-texto: ${tono!.toLowerCase()};`);
    expect(css.contenido).toContain(`--fuente-titulos: "${a.tipografia.activo.titulos}"`);
    expect(css.contenido).toContain('--tamano-cuerpo: 1rem; /* 16 px · 10 pt */');
    expect(css.contenido.match(/--tamano-/g)).toHaveLength(6);
  });

  it('Tailwind v4 usa @theme y v3 es un tailwind.config.js válido', () => {
    const { a, archivos } = tokens(crear());
    const v4 = archivos.find((x) => x.id === 'tailwind4')!.contenido;
    expect(v4).toContain('@theme {');
    expect(v4).toMatch(/--text-h1: [\d.]+rem;/);
    expect(v4).toContain(`--font-texto: "${a.tipografia.activo.texto}"`);
    const v3 = archivos.find((x) => x.id === 'tailwind3')!;
    expect(v3.archivo).toBe('tailwind.config.js');
    const modulo: { exports: { theme: { extend: Record<string, Record<string, unknown>> } } } = { exports: {} as never };
    new Function('module', v3.contenido)(modulo);
    const ext = modulo.exports.theme.extend;
    expect((ext.colors.principal as Record<string, string>).DEFAULT).toBe(a.color.activa.colores.principal.toLowerCase());
    expect(Object.keys(ext.colors.principal as object)).toEqual(expect.arrayContaining(['50', '500', '900']));
    expect(ext.fontFamily.titulos).toEqual(expect.arrayContaining([a.tipografia.activo.titulos]));
    expect(ext.fontSize.cuerpo).toBe('1rem');
  });

  it('el JSON cumple el formato estable 2025.10 de la DTCG', async () => {
    const id = crear();
    responder(id, { C1: { rangos: ['r65'], texto: '' } });
    const { archivos } = tokens(id);
    const json = archivos.find((x) => x.id === 'dtcg')!;
    expect(json.archivo).toBe('sazon-de-la-5.tokens.json');
    const config = defineConfig({}, { cwd: new URL('file:///') });
    const { tokens: leidos } = await parse([{ filename: new URL('file:///marca.tokens.json'), src: json.contenido }], { config });
    expect(leidos['color.principal']?.$type).toBe('color');
    expect(leidos['color.principal.500']?.$type).toBe('color');
    expect(leidos['tipografia.h1']?.$type).toBe('typography');
    expect(leidos['fuente.titulos']?.$type).toBe('fontFamily');
    // Público de 55+: el cuerpo sube un paso (20 px).
    const datos = JSON.parse(json.contenido);
    expect(datos.tamano.cuerpo.$value).toEqual({ value: 1.25, unit: 'rem' });
    for (const c of datos.color.principal.$root.$value.components) expect(c).toBeGreaterThanOrEqual(0);
  });

  it('la lista para Canva trae los cinco HEX y el recordatorio de las letras', () => {
    const { a, archivos } = tokens(crear());
    const canva = archivos.find((x) => x.id === 'canva')!.contenido;
    for (const hex of Object.values(a.color.activa.colores)) expect(canva).toContain(hex.toUpperCase());
    expect(canva).toContain('Canva Pro');
    expect(canva).toContain(a.tipografia.activo.titulos);
  });
});
