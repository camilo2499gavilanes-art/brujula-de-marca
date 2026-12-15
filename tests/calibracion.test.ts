// Calibración de los motores (Fase 3, bloque 3): con los valores del brief todo sale idéntico a antes,
// cada valor calibrable mueve algo, y la calibración se guarda, se exporta, se importa y se respalda.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { CALIBRACION, EMOCIONES, PALETAS, PREGUNTAS, emocionPorId, preguntaPorId } from '../src/data';
import {
  BRIEF, CLAVES, PARAMETROS, SENALES, SIN_CALIBRAR, conValor, limpiarCalibracion, parametroPorClave, resolver, valorActual, type Calibracion,
} from '../src/engine/calibracion';
import { calcularPersonalidad } from '../src/engine/personality';
import { adaptar, type ContextoColor } from '../src/engine/palette';
import { contraste } from '../src/engine/contrast';
import { leerArchivo, serializarCalibracion, serializarRespaldo } from '../src/store/importar';
import { useApp } from '../src/store/store';
import { analizar } from '../src/store/useAnalisis';
import { huellaAnalisis, proyectosAlAzar } from './ayudas/proyectosAlAzar';
import type { ProyectoGuardado, Respuesta } from '../src/types';

const FOTO = JSON.parse(readFileSync('tests/golden/analisis-brief.json', 'utf8')) as Record<string, { huella: string }>;
const PROYECTOS = proyectosAlAzar();
const cal = (valores: Record<string, number>): Calibracion => ({ valores });
const r = (preguntaId: string, valor: unknown): Respuesta => ({ preguntaId, valor, actualizada: '2026-12-15T10:00:00.000Z' });

describe('con los valores del brief, los resultados son idénticos a los de antes de la calibración', () => {
  it('120 proyectos al azar en los 15 sectores dan el mismo análisis completo (personalidad, color, letras, voz y kit)', () => {
    expect(PROYECTOS).toHaveLength(120);
    const distintos = PROYECTOS.filter((p) => huellaAnalisis(analizar(p)) !== FOTO[p.id]?.huella).map((p) => p.id);
    expect(distintos).toEqual([]);
  });

  it('una calibración vacía, o con valores iguales a los iniciales, es exactamente la del brief', () => {
    expect(resolver(SIN_CALIBRAR)).toBe(BRIEF);
    expect(resolver(cal({ 'puntaje.bonoNicho': 0.15, 'emocion.calma.y': -0.55 }))).toBe(BRIEF);
    expect(BRIEF.preguntas).toBe(PREGUNTAS);
    for (const p of PROYECTOS.slice(0, 15)) expect(huellaAnalisis(analizar(p, resolver(cal({ 'adaptacion.tonoDiferencia': 60 }))))).toBe(FOTO[p.id].huella);
  });
});

describe('catálogo de valores calibrables', () => {
  it('los valores fijos del JSON son los del tipo, con su valor inicial dentro de su rango', () => {
    expect(CALIBRACION.parametros.map((p) => p.clave)).toEqual([...CLAVES]);
    for (const p of PARAMETROS) {
      expect(p.inicial, p.clave).toBeGreaterThanOrEqual(p.min);
      expect(p.inicial, p.clave).toBeLessThanOrEqual(p.max);
      expect(p.paso, p.clave).toBeGreaterThan(0);
    }
    expect(new Set(PARAMETROS.map((p) => p.clave)).size).toBe(PARAMETROS.length);
  });

  it('los valores del brief coinciden con el brief: pesos de T, bono del nicho, 60°, 0.08 y los umbrales de F2', () => {
    const v = BRIEF.v;
    expect([v['objetivo.pesoE'], v['objetivo.pesoP'], v['objetivo.pesoA'], v['objetivo.pesoN']]).toEqual([0.4, 0.25, 0.15, 0.2]);
    expect([v['objetivo.pesoNEncajar'], v['objetivo.pesoNDestacar'], v['objetivo.pesoArqPrincipal']]).toEqual([0.3, 0.1, 0.7]);
    expect([v['puntaje.bonoNicho'], v['puntaje.pesoCroma'], v['adaptacion.tonoDiferencia'], v['adaptacion.umbralFavorito']]).toEqual([0.15, 0.5, 60, 0.08]);
    expect([v['f2.baratoCroma'], v['f2.frioX'], v['f2.aburridoCroma'], v['f2.anticuadoX'], v['f2.anticuadoY']]).toEqual([0.8, 0.5, 0.35, -0.2, 0.7]);
    expect([v['contradicciones.alto'], v['contradicciones.bajo'], v['personalidad.pesoE4']]).toEqual([6, 2, 2]);
  });

  it('las coordenadas de las 16 emociones y los 12 arquetipos, y los efectos de las respuestas, son calibrables', () => {
    expect(PARAMETROS.filter((p) => p.grupo === 'emociones')).toHaveLength(16 * 3);
    expect(PARAMETROS.filter((p) => p.grupo === 'arquetipos')).toHaveLength(12 * 3);
    expect(parametroPorClave.get('emocion.calma.y')?.inicial).toBe(-0.55);
    expect(parametroPorClave.get('efecto.E2.divertida.personalidad.emocion')?.inicial).toBe(2);
    expect(parametroPorClave.get('efecto.E2.divertida.mapa.croma')?.inicial).toBe(0.2);
    expect(parametroPorClave.get('efecto.F5.valle.bonusFamilias.raiz_tropical')).toBeDefined();
    // E4 es elección directa: sus efectos no se usan, así que no se calibran. Tampoco las preguntas sin efectos.
    expect(SENALES.some((s) => s.pregunta === 'E4' || s.pregunta === 'B1')).toBe(false);
    expect(new Set(SENALES.map((s) => s.pregunta))).toEqual(new Set(['B5', 'C2', 'D6', 'E2', 'E3', 'F3', 'F5', 'G1']));
  });

  it('marca el origen: E2 y los extremos de D6 vienen del brief; los adjetivos de E3, de la app', () => {
    const origen = (id: string) => SENALES.find((s) => s.id === id)?.origen;
    expect([origen('E2.seria'), origen('D6.exclusivo'), origen('B5.honestidad')]).toEqual(['brief', 'brief', 'brief']);
    expect([origen('E3.cercana'), origen('D6.similar'), origen('B5.sostenibilidad'), origen('F3.madera')]).toEqual(['app', 'app', 'app', 'app']);
    expect(parametroPorClave.get('personalidad.factorNo')?.origen).toBe('app');
  });

  it('no se calibran el 4.5:1 de WCAG ni los colores de las familias', () => {
    expect(PARAMETROS.some((p) => /^(paleta|familia)\.|contraste|minimoTexto|wcag/i.test(p.clave))).toBe(false);
  });
});

describe('validación', () => {
  it('descarta claves desconocidas, valores que no son números y valores fuera de rango, y los cuenta', () => {
    const { calibracion, descartados } = limpiarCalibracion({
      valores: { 'puntaje.bonoNicho': 0.3, 'inventado': 1, 'adaptacion.tonoDiferencia': 500, 'objetivo.pesoE': '0.5', 'emocion.calma.x': Number.NaN, 'f2.frioX': 0.5 },
    });
    expect(calibracion).toEqual({ valores: { 'puntaje.bonoNicho': 0.3 } });
    expect(descartados).toBe(4); // f2.frioX es igual al inicial: se omite sin contarlo como error
    expect(limpiarCalibracion('hola')).toEqual({ calibracion: SIN_CALIBRAR, descartados: 0 });
    expect(limpiarCalibracion({ valores: [1, 2] }).calibracion).toEqual(SIN_CALIBRAR);
  });

  it('cambiar un valor lo recorta a su rango; volver al inicial (o null) lo borra', () => {
    let c = conValor(SIN_CALIBRAR, 'adaptacion.tonoDiferencia', 400);
    expect(c.valores).toEqual({ 'adaptacion.tonoDiferencia': 180 });
    expect(valorActual(c, 'adaptacion.tonoDiferencia')).toBe(180);
    c = conValor(c, 'adaptacion.tonoDiferencia', 60);
    expect(c.valores).toEqual({});
    c = conValor(conValor(c, 'puntaje.bonoNicho', 0.2), 'puntaje.bonoNicho', null);
    expect(c.valores).toEqual({});
    expect(conValor(c, 'no.existe', 3)).toBe(c);
    expect(valorActual(c, 'emocion.calma.y')).toBe(-0.55);
  });

  it('resolver no toca los datos originales y guarda el resultado por calibración', () => {
    const antes = JSON.stringify([PREGUNTAS, EMOCIONES]);
    const c = cal({ 'efecto.E2.divertida.personalidad.emocion': 4, 'emocion.calma.y': 0.5, 'personalidad.factorNo': 1 });
    const resuelto = resolver(c);
    expect(resolver(c)).toBe(resuelto);
    expect(resuelto.cambios).toBe(3);
    expect(resuelto.pregunta('E2')?.deslizadores?.find((d) => d.id === 'seria_divertida')?.derecha.efectos?.personalidad?.emocion).toBe(4);
    expect(resuelto.pregunta('E3')?.factorNo).toBe(1);
    expect(resuelto.puntoEmocion('calma')).toEqual({ x: 0.3, y: 0.5, croma: 0.25 });
    expect(resuelto.pregunta('B1')).toBe(preguntaPorId.get('B1'));
    expect(JSON.stringify([PREGUNTAS, EMOCIONES])).toBe(antes);
    expect(emocionPorId.get('calma')?.punto.y).toBe(-0.55);
  });
});

describe('cada valor calibrable cambia algún resultado', () => {
  // Para cada valor fijo se prueba el mínimo y el máximo sobre los 120 proyectos hasta que alguno cambie.
  const cambiaAlgo = (valores: Record<string, number>, proyectos: ProyectoGuardado[] = PROYECTOS) => {
    const c = resolver(cal(valores));
    return proyectos.some((p) => huellaAnalisis(analizar(p, c)) !== FOTO[p.id].huella);
  };
  const RAROS = new Set(['puntaje.vetadoOtro', 'adaptacion.limiteLPrincipal']);

  for (const clave of CLAVES.filter((c) => !RAROS.has(c))) {
    it(clave, () => {
      const p = parametroPorClave.get(clave)!;
      const extremos = [p.min, p.max].filter((x) => x !== p.inicial);
      expect(extremos.some((x) => cambiaAlgo({ [clave]: x }))).toBe(true);
    });
  }

  it('puntaje.vetadoOtro: un vetado parecido al secundario de una familia la castiga', () => {
    // Vetar el secundario de "Confianza sólida" (#3D6E9E) castiga a la familia con 0.2 (y con 2 al máximo).
    const base: ProyectoGuardado = { ...PROYECTOS[0], nicho: 'tecnologia', respuestas: { ...PROYECTOS[0].respuestas, F4: r('F4', { encanta: [], vetados: ['#3D6E9E'] }) } };
    const puntaje = (valores: Record<string, number>) => analizar(base, resolver(cal(valores))).color.propuestas.map((x) => x.puntaje);
    expect(puntaje({ 'puntaje.vetadoOtro': 2 })).not.toEqual(puntaje({}));
  });

  it('adaptacion.limiteLPrincipal: sin margen, el principal no recupera luminosidad para el texto que la familia le pone encima', () => {
    // Exclusiva y enérgica al máximo oscurecen el naranja de "Energía en movimiento", que lleva texto oscuro encima.
    const familia = PALETAS.find((f) => f.id === 'energia_movimiento')!;
    const ctx: ContextoColor = {
      respuestas: { E2: r('E2', { cercana_exclusiva: 7, tranquila_energica: 7 }) }, nicho: 'deporte_fitness',
      objetivo: { punto: familia.punto, calculado: familia.punto, manual: false, pesos: { E: 0, P: 0, A: 0, N: 0 }, razones: [] },
    };
    const conMargen = adaptar(familia, ctx, 'equilibrio').colores;
    const sinMargen = adaptar(familia, { ...ctx, cal: resolver(cal({ 'adaptacion.limiteLPrincipal': 0 })) }, 'equilibrio').colores;
    expect(sinMargen.principal).not.toBe(conMargen.principal);
    expect(contraste(conMargen[familia.textoSobrePrincipal], conMargen.principal)).toBeGreaterThanOrEqual(4.5);
  });

  it('las coordenadas de una emoción y de un arquetipo mueven el objetivo', () => {
    const p: ProyectoGuardado = { ...PROYECTOS[2], objetivoManual: undefined, respuestas: { ...PROYECTOS[2].respuestas, F1: r('F1', ['calma']), E4: r('E4', { principal: 'sabio', secundario: 'heroe' }) } };
    const punto = (valores: Record<string, number>) => analizar(p, resolver(cal(valores))).color.objetivo.punto;
    expect(punto({ 'emocion.calma.x': -1 })).not.toEqual(punto({}));
    expect(punto({ 'arquetipo.sabio.y': -1 })).not.toEqual(punto({}));
  });

  it('los efectos de una respuesta mueven la personalidad, el mapa y los bonos de familia', () => {
    const respuestas = { E2: r('E2', { seria_divertida: 7 }), F3: r('F3', { madera_metal: 'izquierda' }), F5: r('F5', { chips: ['valle'] }), E3: r('E3', { si: [], no: ['lujosa'] }) };
    const personalidad = (valores: Record<string, number>) => calcularPersonalidad(resolver(cal(valores)).preguntas, respuestas, resolver(cal(valores))).dimensiones;
    expect(personalidad({ 'efecto.E2.divertida.personalidad.emocion': 5 }).emocion).toBeGreaterThan(personalidad({}).emocion);
    expect(personalidad({ 'personalidad.factorNo': 1 })).not.toEqual(personalidad({}));
    const p: ProyectoGuardado = { ...PROYECTOS[3], objetivoManual: undefined, respuestas: { ...PROYECTOS[3].respuestas, ...respuestas } };
    const color = (valores: Record<string, number>) => analizar(p, resolver(cal(valores))).color;
    const madera = SENALES.find((s) => s.id === 'F3.madera')!.campos.find((c) => c.clave.endsWith('mapa.x'))!;
    expect(color({ [madera.clave]: madera.inicial === 1 ? -1 : 1 }).objetivo.punto).not.toEqual(color({}).objetivo.punto);
    const puntajes = (valores: Record<string, number>) => color(valores).propuestas.map((x) => x.puntaje);
    expect(puntajes({ 'efecto.F5.valle.bonusFamilias.frescura_limpia': 1 })).not.toEqual(puntajes({}));
  });
});

describe('guardar, exportar, importar y respaldar', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, calibracion: SIN_CALIBRAR, ajustes: { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: '' } }));

  it('el almacén guarda solo las diferencias y vuelve al inicial valor por valor', () => {
    const { calibrar } = useApp.getState();
    calibrar('puntaje.bonoNicho', 0.3);
    calibrar('emocion.calma.y', 0.1);
    expect(useApp.getState().calibracion.valores).toEqual({ 'puntaje.bonoNicho': 0.3, 'emocion.calma.y': 0.1 });
    calibrar('puntaje.bonoNicho', null);
    calibrar('emocion.calma.y', -0.55);
    expect(useApp.getState().calibracion.valores).toEqual({});
  });

  it('el archivo de calibración se exporta y se vuelve a leer igual; lo inválido se descarta y se cuenta', () => {
    const c = cal({ 'puntaje.bonoNicho': 0.3, 'efecto.E2.divertida.personalidad.emocion': 3 });
    const r1 = leerArchivo(serializarCalibracion(c));
    expect(r1).toEqual({ ok: true, tipo: 'calibracion', calibracion: c, descartados: 0 });
    const r2 = leerArchivo(JSON.stringify({ app: 'brujula-de-marca', tipo: 'calibracion', version: 1, valores: { 'puntaje.bonoNicho': 9, x: 1 } }));
    expect(r2).toEqual({ ok: true, tipo: 'calibracion', calibracion: SIN_CALIBRAR, descartados: 2 });
    expect(leerArchivo(JSON.stringify({ app: 'otra', tipo: 'calibracion', version: 1, valores: {} }))).toMatchObject({ ok: false });
    expect(leerArchivo(JSON.stringify({ app: 'brujula-de-marca', tipo: 'calibracion', version: 2, valores: {} }))).toMatchObject({ ok: false, error: 'versionNueva' });
    expect(useApp.getState().reemplazarCalibracion({ valores: { 'puntaje.bonoNicho': 0.3, y: 2 } })).toBe(1);
    expect(useApp.getState().calibracion.valores).toEqual({ 'puntaje.bonoNicho': 0.3 });
  });

  it('el respaldo lleva la calibración; al restaurar entra solo si aquí no hay una propia', () => {
    const c = cal({ 'adaptacion.tonoDiferencia': 90 });
    const leido = leerArchivo(serializarRespaldo([], useApp.getState().ajustes, new Date(), c));
    expect(leido.ok && leido.tipo === 'respaldo' && leido.calibracion).toEqual(c);
    const sinCal = leerArchivo(serializarRespaldo([], useApp.getState().ajustes, new Date(), SIN_CALIBRAR));
    expect(sinCal.ok && sinCal.tipo === 'respaldo' && 'calibracion' in sinCal).toBe(false);

    expect(useApp.getState().restaurarRespaldo([], undefined, c).calibracionRestaurada).toBe(true);
    expect(useApp.getState().calibracion).toEqual(c);
    expect(useApp.getState().restaurarRespaldo([], undefined, cal({ 'adaptacion.tonoDiferencia': 120 })).calibracionRestaurada).toBe(false);
    expect(useApp.getState().calibracion).toEqual(c);
    expect(useApp.getState().restaurarRespaldo([], undefined, undefined).calibracionRestaurada).toBeUndefined();
  });
});
