// IA opcional (bloque 4): pedido, lectura de la respuesta, revisión de cada propuesta, clave y llamada a la API.
// El SDK está simulado: ninguna prueba sale a internet.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IA } from '../src/data';
import {
  armarPedido, contextoDePedido, leerRespuesta, marcasAjenas, MODELOS, propuestasDe, revisarPropuesta, tipoDeClave,
  type ClaveIA, type ContextoPedido,
} from '../src/engine/ia';
import { analizar } from '../src/store/useAnalisis';
import { iaDe, IA_INICIAL, type Ajustes } from '../src/store/store';
import { leerArchivo, serializarProyecto, serializarRespaldo } from '../src/store/importar';
import { borrarClave, ENTRADA_CLAVE, guardarClave, leerClave } from '../src/features/ia/clave';
import { pedirAClaude } from '../src/features/ia/cliente';
import { proyectosAlAzar } from './ayudas/proyectosAlAzar';
import type { ClaveTexto, ProyectoGuardado, Trato } from '../src/types';

const { crear, construidos, Errores } = vi.hoisted(() => {
  class APIError extends Error {}
  class APIUserAbortError extends APIError {}
  class APIConnectionError extends APIError {}
  class AuthenticationError extends APIError {}
  class PermissionDeniedError extends APIError {}
  class PaymentRequiredError extends APIError {}
  class RateLimitError extends APIError {}
  class InternalServerError extends APIError {}
  class BadRequestError extends APIError {}
  return {
    crear: vi.fn(),
    construidos: [] as Record<string, unknown>[],
    Errores: { APIError, APIUserAbortError, APIConnectionError, AuthenticationError, PermissionDeniedError, PaymentRequiredError, RateLimitError, InternalServerError, BadRequestError },
  };
});

vi.mock('@anthropic-ai/sdk', () => {
  class Anthropic {
    static APIError = Errores.APIError;
    static APIUserAbortError = Errores.APIUserAbortError;
    static APIConnectionError = Errores.APIConnectionError;
    static AuthenticationError = Errores.AuthenticationError;
    static PermissionDeniedError = Errores.PermissionDeniedError;
    static PaymentRequiredError = Errores.PaymentRequiredError;
    static RateLimitError = Errores.RateLimitError;
    static InternalServerError = Errores.InternalServerError;
    static BadRequestError = Errores.BadRequestError;
    beta = { messages: { create: (...a: unknown[]) => crear(...a) } };
    constructor(o: Record<string, unknown>) { construidos.push(o); }
  }
  return { default: Anthropic };
});

const CLAVES_IA: ClaveTexto[] = ['proposito', 'mision', 'promesa', 'posicionamiento', 'unicidad', 'pitch', 'eslogan0', 'eslogan4', 'bio', 'whatsapp', 'queja', 'lanzamiento', 'firma'];
const proyectos = proyectosAlAzar(2026, 2);

function contexto(p: ProyectoGuardado, clave: ClaveIA, trato?: Trato): ContextoPedido {
  const proyecto = trato ? { ...p, respuestas: { ...p.respuestas, G1: { preguntaId: 'G1', valor: trato, actualizada: p.actualizado } } } as ProyectoGuardado : p;
  const a = analizar(proyecto);
  const todos = [...a.voz.plataforma, ...a.voz.esloganes, ...a.voz.muestras];
  const plantilla = todos.find((x) => x.clave === clave)?.sugerido ?? '';
  return contextoDePedido({ nombre: proyecto.nombre, nicho: proyecto.nicho, efectivas: a.efectivas }, a, clave, plantilla, proyecto.esloganElegido);
}

const base = (): ContextoPedido => ({
  clave: 'mision', nombre: 'Café La Montaña', sector: 'Alimentos y bebidas',
  datos: { marca: 'Café La Montaña', proposito: 'llevar el café de nuestra finca a la mesa', publico: 'personas de 25 a 44 años', pruebas: 'tostamos cada semana', categoria: '', unidad: 'café' },
  valores: ['Honestidad'], dimensiones: ['Sinceridad', 'Competencia'], arquetipos: { principal: 'Cuidador', secundario: 'Inocente' },
  voz: { trato: 'tu', registro: 'neutro', rasgos: ['Cercanos, pero no confianzudos'], palabrasSi: ['finca'], palabrasNo: ['barato'] },
  competidores: ['Juan Valdez', 'Café Oma'],
  plantilla: 'Llevamos el café de nuestra finca a tu mesa.',
});

describe('qué textos se pueden pedir', () => {
  it('la plataforma, los cinco eslóganes y los textos de ejemplo; no los prompts del logo', () => {
    expect(tipoDeClave('eslogan0')).toBe('eslogan');
    expect(tipoDeClave('eslogan4')).toBe('eslogan');
    expect(tipoDeClave('bio')).toBe('bio');
    expect(tipoDeClave('pitch')).toBe('pitch');
    expect(tipoDeClave('prompt_midjourney_es' as ClaveTexto)).toBeNull();
    expect(tipoDeClave('nombre')).toBe('nombre');
  });
  it('los modelos son Opus 5.5 (por defecto, con respaldo automático) y Haiku 5.5', () => {
    expect(MODELOS.map((m) => m.nombre)).toEqual(['Claude Opus 5.5', 'Claude Haiku 5.5']);
    expect(MODELOS[0].respaldoAutomatico).toBe(true);
    expect(MODELOS[1].respaldoAutomatico).toBe(false);
  });
});

describe('pedido', () => {
  it('lleva el trato, el largo máximo, los datos de la marca y la plantilla, y pide JSON', () => {
    const p = armarPedido({ ...base(), clave: 'eslogan2', plantilla: 'Café de finca, sin afán' });
    expect(p.tipo).toBe('eslogan');
    expect(p.opciones).toBe(5);
    expect(p.usuario).toContain('5 palabras');
    expect(p.usuario).toContain('tú (quieres, tienes, escríbenos)');
    expect(p.usuario).toContain('Café La Montaña');
    expect(p.usuario).toContain('llevar el café de nuestra finca a la mesa');
    expect(p.usuario).toContain('«Café de finca, sin afán»');
    expect(p.sistema).toContain('{"opciones"');
    expect(p.sistema).toMatch(/No inventes cifras/);
    expect(p.completo.startsWith(p.sistema)).toBe(true);
  });
  it('la bio pide 150 caracteres y el pitch unos 35 segundos', () => {
    expect(armarPedido({ ...base(), clave: 'bio' }).usuario).toContain('150 caracteres');
    expect(armarPedido({ ...base(), clave: 'pitch' }).usuario).toMatch(/35 segundos hablados \(unas 88 palabras\)/);
    expect(armarPedido({ ...base(), clave: 'mision' }).opciones).toBe(IA.opciones);
  });
  it('cada trato se nombra con sus formas', () => {
    expect(armarPedido({ ...base(), voz: { ...base().voz, trato: 'usted' } }).usuario).toContain('usted (quiere, tiene, escríbanos)');
    expect(armarPedido({ ...base(), voz: { ...base().voz, trato: 'vos' } }).usuario).toContain('vos, con voseo');
  });
  it('omite los datos que faltan y no deja líneas vacías de más', () => {
    const p = armarPedido(base());
    expect(p.usuario).not.toContain('Categoría:');
    expect(p.usuario).not.toMatch(/\n{3,}/);
  });
  it('con proyectos reales, el pedido nunca lleva fotos, colores ni datos de contacto', () => {
    for (const p of proyectos.slice(0, 12)) {
      for (const clave of CLAVES_IA) {
        const pedido = armarPedido(contexto(p, clave));
        expect(pedido.completo).not.toMatch(/data:|base64|#[0-9a-f]{6}\b/i);
        expect(pedido.usuario).toContain(p.nombre.trim() || 'sin nombre');
      }
    }
  });
});

describe('lectura de la respuesta', () => {
  it('JSON con opciones, con o sin bloque de código y texto alrededor', () => {
    expect(leerRespuesta('{"opciones": ["Uno", "Dos"]}')).toEqual(['Uno', 'Dos']);
    expect(leerRespuesta('Aquí van:\n```json\n{"opciones": ["Uno", " Dos "]}\n```')).toEqual(['Uno', 'Dos']);
    expect(leerRespuesta('["A", "B", "A"]')).toEqual(['A', 'B']);
  });
  it('sin JSON, una opción por línea sin viñetas, números ni comillas', () => {
    expect(leerRespuesta('- «Café de finca»\n2) "Del campo a tu taza"\n• Sabor de montaña\n\n')).toEqual(['Café de finca', 'Del campo a tu taza', 'Sabor de montaña']);
    expect(leerRespuesta('Un solo texto largo sin saltos.')).toEqual(['Un solo texto largo sin saltos.']);
  });
  it('lee como máximo las opciones configuradas', () => {
    expect(leerRespuesta(JSON.stringify({ opciones: Array.from({ length: 20 }, (_, i) => `Opción ${i}`) }))).toHaveLength(IA.maxOpcionesLeidas);
  });
});

describe('revisión antes de mostrar', () => {
  it('eslogan de 5 palabras o menos', () => {
    const c = { ...base(), clave: 'eslogan0' as ClaveTexto };
    expect(revisarPropuesta('Café de finca, sin afán', c)).toEqual([]);
    expect(revisarPropuesta('Café de nuestra finca para siempre', c)).toEqual([{ tipo: 'palabras', n: 6, max: 5 }]);
  });
  it('bio de 150 caracteres o menos y pitch de 35 segundos o menos', () => {
    expect(revisarPropuesta('a'.repeat(151), { ...base(), clave: 'bio' })).toContainEqual({ tipo: 'caracteres', n: 151, max: 150 });
    expect(revisarPropuesta('a'.repeat(150), { ...base(), clave: 'bio' })).toEqual([]);
    expect(revisarPropuesta(Array(100).fill('palabra').join(' '), { ...base(), clave: 'pitch' })[0]).toMatchObject({ tipo: 'segundos', max: 35 });
  });
  it('detecta el trato mezclado', () => {
    const conTrato = (trato: Trato) => ({ ...base(), voz: { ...base().voz, trato } });
    expect(revisarPropuesta('Escríbenos y cuéntanos qué quieres.', conTrato('usted'))).toContainEqual({ tipo: 'trato', palabra: 'Escríbenos' });
    expect(revisarPropuesta('Escríbanos cuando guste.', conTrato('usted'))).toEqual([]);
    expect(revisarPropuesta('Si querés, escribinos.', conTrato('tu'))[0]).toMatchObject({ tipo: 'trato' });
    expect(revisarPropuesta('Si quieres, escríbenos.', conTrato('vos'))[0]).toMatchObject({ tipo: 'trato' });
    expect(revisarPropuesta('Te esperamos con tu café. Escribinos.', conTrato('vos'))).toEqual([]);
    expect(revisarPropuesta('¿Usted ya probó el café?', conTrato('tu'))).toContainEqual({ tipo: 'trato', palabra: 'Usted' });
  });
  it('el té no se confunde con te', () => {
    expect(revisarPropuesta('Café y té de la finca.', { ...base(), voz: { ...base().voz, trato: 'usted' } })).toEqual([]);
  });
  it('marca las cifras y promesas que no salen de las respuestas', () => {
    expect(revisarPropuesta('Más de 500 familias ya lo prueban.', base())).toContainEqual({ tipo: 'cifra', cifra: '500' });
    expect(revisarPropuesta('El mejor café de la región.', base())).toContainEqual({ tipo: 'promesa', palabra: 'El mejor' });
    expect(revisarPropuesta('Café garantizado.', base())).toContainEqual({ tipo: 'promesa', palabra: 'garantizado' });
    const conDatos = { ...base(), datos: { ...base().datos, pruebas: '500 familias y certificado orgánico' } };
    expect(revisarPropuesta('Más de 500 familias, café certificado.', conDatos)).toEqual([]);
    expect(revisarPropuesta('Para personas de 25 a 44 años.', base())).toEqual([]);
  });
  it('un texto vacío no es una propuesta', () => {
    expect(revisarPropuesta('   ', base())).toEqual([{ tipo: 'vacio' }]);
  });
  it('las plantillas de la app pasan su propia revisión de trato en tú, usted y vos', () => {
    const fallas: string[] = [];
    for (const p of proyectos.slice(0, 15)) {
      for (const trato of ['tu', 'usted', 'vos'] as Trato[]) {
        for (const clave of CLAVES_IA) {
          const c = contexto(p, clave, trato);
          const malos = revisarPropuesta(c.plantilla, c).filter((x) => x.tipo === 'trato');
          if (c.plantilla && malos.length) fallas.push(`${p.nicho} ${trato} ${clave}: ${JSON.stringify(malos)} en «${c.plantilla}»`);
        }
      }
    }
    expect(fallas).toEqual([]);
  });
  it('las marcas de un trato no se cuentan como ajenas en ese mismo trato', () => {
    expect(marcasAjenas('vos')).not.toContain('te');
    expect(marcasAjenas('usted')).toContain('te');
    expect(marcasAjenas('tu')).toContain('querés');
  });
  it('propuestasDe lee y revisa de una vez', () => {
    const r = propuestasDe('{"opciones": ["Café de finca", "El mejor café del mundo entero"]}', { ...base(), clave: 'eslogan1' });
    expect(r[0].problemas).toEqual([]);
    expect(r[1].problemas.map((x) => x.tipo)).toEqual(['palabras', 'promesa']);
  });
});

describe('ajustes y clave', () => {
  const memoria = new Map<string, string>();
  beforeEach(() => {
    memoria.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => memoria.get(k) ?? null,
      setItem: (k: string, v: string) => void memoria.set(k, v),
      removeItem: (k: string) => void memoria.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('la IA viene apagada y los ajustes viejos se completan', () => {
    expect(IA_INICIAL.activa).toBe(false);
    expect(iaDe({})).toEqual({ activa: false, modo: 'clave', modelo: 'opus' });
    expect(iaDe({ ia: { activa: true, modo: 'copiar', modelo: 'haiku' } }).modo).toBe('copiar');
  });
  it('la clave se guarda sin espacios en su propia entrada y se borra', () => {
    expect(guardarClave('  sk-prueba-1234  ')).toBe(true);
    expect(memoria.get(ENTRADA_CLAVE)).toBe('sk-prueba-1234');
    expect(leerClave()).toBe('sk-prueba-1234');
    expect(guardarClave('   ')).toBe(false);
    borrarClave();
    expect(leerClave()).toBe('');
  });
  it('la clave nunca va en el respaldo ni en un proyecto exportado', () => {
    guardarClave('sk-secreta-que-no-debe-salir');
    const ajustes: Ajustes = { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: '', ia: { activa: true, modo: 'clave', modelo: 'opus', avisoAceptado: '2026-12-15T00:00:00.000Z' } };
    const respaldo = serializarRespaldo(proyectos.slice(0, 2), ajustes);
    expect(respaldo).not.toContain('sk-secreta');
    expect(serializarProyecto(proyectos[0])).not.toContain('sk-secreta');
    const r = leerArchivo(respaldo);
    expect(r.ok && r.tipo === 'respaldo' && r.ajustes?.ia).toEqual(ajustes.ia);
  });
  it('al restaurar, los ajustes de IA dañados quedan en valores seguros', () => {
    const archivo = JSON.parse(serializarRespaldo([], { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: 'X' }));
    archivo.ajustes.ia = { activa: 'sí', modo: 'otro', modelo: 'gpt', avisoAceptado: 'ayer', clave: 'sk-colada' };
    const r = leerArchivo(JSON.stringify(archivo));
    expect(r.ok && r.tipo === 'respaldo' && r.ajustes?.ia).toEqual({ activa: false, modo: 'clave', modelo: 'opus' });
  });
});

describe('llamada a la API (SDK simulado)', () => {
  const pedido = { clave: 'sk-prueba', sistema: 'Sistema', usuario: 'Usuario' };
  beforeEach(() => { crear.mockReset(); construidos.length = 0; });

  it('Opus 5.5: navegador permitido, salida JSON, esfuerzo explícito y respaldo automático', async () => {
    crear.mockResolvedValue({ stop_reason: 'end_turn', model: MODELOS[0].modelo, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"opciones":["A"]}' }] });
    const r = await pedirAClaude({ ...pedido, modelo: 'opus' });
    expect(r).toEqual({ ok: true, texto: '{"opciones":["A"]}', modelo: MODELOS[0].modelo });
    expect(construidos[0]).toMatchObject({ apiKey: 'sk-prueba', dangerouslyAllowBrowser: true });
    const [params] = crear.mock.calls[0];
    expect(params).toMatchObject({
      model: MODELOS[0].modelo, max_tokens: IA.maxTokens, system: 'Sistema',
      messages: [{ role: 'user', content: 'Usuario' }],
      output_config: { effort: 'medium', format: { type: 'json_schema' } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    });
    expect(params).not.toHaveProperty('thinking');
  });
  it('Haiku 5.5: sin respaldo automático', async () => {
    crear.mockResolvedValue({ stop_reason: 'end_turn', model: MODELOS[1].modelo, content: [{ type: 'text', text: 'x' }] });
    await pedirAClaude({ ...pedido, modelo: 'haiku' });
    const [params] = crear.mock.calls[0];
    expect(params.model).toBe(MODELOS[1].modelo);
    expect(params).not.toHaveProperty('fallbacks');
    expect(params).not.toHaveProperty('betas');
  });
  it('un rechazo o una respuesta vacía no se muestran como propuestas', async () => {
    crear.mockResolvedValueOnce({ stop_reason: 'refusal', model: 'm', content: [] });
    expect(await pedirAClaude({ ...pedido, modelo: 'opus' })).toEqual({ ok: false, error: 'rechazo' });
    crear.mockResolvedValueOnce({ stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: '  ' }] });
    expect(await pedirAClaude({ ...pedido, modelo: 'opus' })).toEqual({ ok: false, error: 'vacio' });
  });
  it('clasifica los errores por su clase', async () => {
    const casos: [Error, string][] = [
      [new Errores.AuthenticationError(), 'clave'], [new Errores.PermissionDeniedError(), 'permiso'], [new Errores.PaymentRequiredError(), 'saldo'],
      [new Errores.RateLimitError(), 'limite'], [new Errores.InternalServerError(), 'saturado'], [new Errores.APIConnectionError(), 'red'],
      [new Errores.APIUserAbortError(), 'cancelado'], [new Errores.BadRequestError(), 'otro'], [new Error('raro'), 'otro'],
    ];
    for (const [error, esperado] of casos) {
      crear.mockRejectedValueOnce(error);
      expect(await pedirAClaude({ ...pedido, modelo: 'opus' })).toEqual({ ok: false, error: esperado });
    }
  });
});

describe('sin conexión', () => {
  afterEach(() => { vi.doUnmock('@anthropic-ai/sdk'); vi.resetModules(); });
  it('si el SDK no se puede descargar, el pedido termina con error de red (no se queda esperando)', async () => {
    vi.resetModules();
    vi.doMock('@anthropic-ai/sdk', () => { throw new Error('Failed to fetch dynamically imported module'); });
    const { pedirAClaude: pedirSinSDK } = await import('../src/features/ia/cliente');
    expect(await pedirSinSDK({ clave: 'sk-ant-x', modelo: 'opus', sistema: 's', usuario: 'u' })).toEqual({ ok: false, error: 'red' });
  });
});

describe('ideas de nombre', () => {
  const nombre = (): ContextoPedido => ({ ...base(), clave: 'nombre', nombre: '', datos: { ...base().datos, marca: '' }, plantilla: '' });
  it('el pedido pide seis ideas cortas, sin trato ni plantilla, y nombra a la competencia', () => {
    const p = armarPedido({ ...nombre(), datos: { ...nombre().datos, alternativa: 'Juan Valdez y Café Oma' } });
    expect(p.tipo).toBe('nombre');
    expect(p.opciones).toBe(6);
    expect(p.usuario).toContain('3 palabras y 30 caracteres');
    expect(p.usuario).toContain('(sin nombre todavía)');
    expect(p.usuario).toContain('Juan Valdez y Café Oma');
    expect(p.usuario).not.toMatch(/^Trato:/m);
    expect(p.usuario).not.toContain('Versión de plantilla');
  });
  it('revisa largo, parecido con la competencia, cifras y promesas; no el trato', () => {
    expect(revisarPropuesta('Cumbre', nombre())).toEqual([]);
    expect(revisarPropuesta('Tu Café Cumbre', { ...nombre(), voz: { ...base().voz, trato: 'usted' } })).toEqual([]);
    expect(revisarPropuesta('Tu Café de Altura', nombre())).toEqual([{ tipo: 'palabras', n: 4, max: 3 }]);
    expect(revisarPropuesta('Cafetería Montañera Internacional', nombre())).toEqual([{ tipo: 'caracteres', n: 33, max: 30 }]);
    expect(revisarPropuesta('JUAN VALDÉZ', nombre())).toEqual([{ tipo: 'competidor', nombre: 'Juan Valdez' }]);
    expect(revisarPropuesta('Café Oma Premium', nombre())).toEqual([{ tipo: 'competidor', nombre: 'Café Oma' }]);
    expect(revisarPropuesta('Oma', nombre())).toEqual([{ tipo: 'competidor', nombre: 'Café Oma' }]);
    expect(revisarPropuesta('Valdivia', nombre())).toEqual([]);
    expect(revisarPropuesta('Café 1968', nombre())).toEqual([{ tipo: 'cifra', cifra: '1968' }]);
    expect(revisarPropuesta('El Mejor Café', nombre())).toEqual([{ tipo: 'promesa', palabra: 'El Mejor' }]);
  });
  it('con proyectos reales, el contexto trae los competidores de D1', () => {
    const conD1 = proyectos.find((p) => contexto(p, 'nombre').competidores.length);
    expect(conD1).toBeDefined();
    for (const c of contexto(conD1!, 'nombre').competidores) expect(typeof c).toBe('string');
  });
});

