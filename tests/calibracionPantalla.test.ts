// Pantalla de calibración: números escritos a mano, textos de cada valor y vista previa antes/después.
import { describe, expect, it } from 'vitest';
import es from '../src/i18n/es.json';
import { traducir } from '../src/i18n';
import { BRIEF, GRUPOS, PARAMETROS, SENALES, conValor, resolver, SIN_CALIBRAR } from '../src/engine/calibracion';
import { ASPECTOS, cambiosPorGrupo, compararConInicial, formatoValor, leerNumero, parametrosDeGrupo, resumir } from '../src/features/calibracion/calibrar';
import { proyectosAlAzar } from './ayudas/proyectosAlAzar';

const existe = (clave: string) => {
  let nodo: unknown = es;
  for (const parte of clave.split('.')) nodo = nodo && typeof nodo === 'object' ? (nodo as Record<string, unknown>)[parte] : undefined;
  if (nodo && typeof nodo === 'object' && 'tu' in nodo && 'usted' in nodo) return true;
  return typeof nodo === 'string' && nodo.length > 0;
};

describe('números escritos a mano', () => {
  it('acepta coma o punto decimal, signo menos tipográfico y espacios', () => {
    expect(leerNumero('0,5')).toBe(0.5);
    expect(leerNumero(' 0.25 ')).toBe(0.25);
    expect(leerNumero('−0,4')).toBe(-0.4);
    expect(leerNumero('-1')).toBe(-1);
    expect(leerNumero('60')).toBe(60);
    expect(leerNumero(',5')).toBe(0.5);
    expect(leerNumero('2,')).toBe(2);
  });
  it('rechaza lo que no es un número', () => {
    for (const malo of ['', ' ', 'abc', '1,2,3', '1.2.3', '--1', '1e3', 'Infinity', 'NaN', '0x10']) expect(leerNumero(malo), malo).toBeNull();
  });
  it('muestra los valores con coma decimal y los decimales del paso', () => {
    expect(formatoValor(0.5, 0.05)).toBe('0,5');
    expect(formatoValor(0.15, 0.01)).toBe('0,15');
    expect(formatoValor(60, 5)).toBe('60');
    expect(formatoValor(0.005, 0.001)).toBe('0,005');
    expect(formatoValor(-0.4, 0.05)).toBe('−0,4');
    expect(leerNumero(formatoValor(-0.15, 0.05))).toBe(-0.15);
    expect(formatoValor(-0.0001, 0.01)).toBe('−0,0001');
    expect(formatoValor(0.123456, 0.01)).toBe('0,1235');
    expect(formatoValor(2, 0.1)).toBe('2');
  });
});

describe('textos de la pantalla', () => {
  it('cada uno de los valores calibrables tiene nombre y explicación', () => {
    const valores = PARAMETROS.filter((p) => p.destino.tipo === 'valor');
    expect(valores).toHaveLength(41);
    const faltan = valores.flatMap((p) => ['nombre', 'ayuda'].map((k) => `calibracion.param.${p.clave}.${k}`)).filter((k) => !existe(k));
    expect(faltan).toEqual([]);
  });
  it('cada grupo, eje y campo de efecto tiene su texto', () => {
    const claves = [
      ...GRUPOS.flatMap((g) => [`calibracion.grupos.${g}.titulo`, `calibracion.grupos.${g}.desc`]),
      ...['x', 'y', 'croma'].map((e) => `calibracion.ejes.${e}`),
      ...['x', 'y', 'croma'].map((e) => `calibracion.desplazamientos.${e}`),
      ...['personalidad', 'arquetipos', 'mapa', 'bonusFamilias'].map((c) => `calibracion.campos.${c}`),
      ...ASPECTOS.map((a) => `calibracion.aspectos.${a}`),
    ];
    expect(claves.filter((k) => !existe(k))).toEqual([]);
  });
  it('los nombres que citan «Tu diferencia» cambian con el trato', () => {
    expect(traducir('calibracion.param.adaptacion.tonoDiferencia.nombre', {}, 'usted')).toContain('Su diferencia');
    expect(traducir('calibracion.param.adaptacion.tonoDiferencia.nombre', {}, 'tu')).toContain('Tu diferencia');
  });
  it('los grupos de valores sueltos suman los 41 y no traen coordenadas ni efectos', () => {
    const total = GRUPOS.reduce((n, g) => n + parametrosDeGrupo(g).length, 0);
    expect(total).toBe(41);
    expect(parametrosDeGrupo('emociones')).toEqual([]);
    expect(parametrosDeGrupo('efectos')).toEqual([]);
  });
});

describe('cambios por grupo', () => {
  it('cuenta cada valor calibrado en su grupo', () => {
    let c = conValor(SIN_CALIBRAR, 'personalidad.pesoE4', 3);
    c = conValor(c, 'emocion.calma.y', 0.5);
    c = conValor(c, 'arquetipo.sabio.x', 0.3);
    const efecto = SENALES[0].campos[0];
    c = conValor(c, efecto.clave, efecto.inicial === 1 ? 2 : 1);
    c = conValor(c, 'color.parecido', 0.2);
    const cuenta = cambiosPorGrupo(c);
    expect(cuenta).toMatchObject({ personalidad: 1, emociones: 1, arquetipos: 1, efectos: 1, contradicciones: 1, objetivo: 0 });
  });
  it('ignora claves que no existen', () => {
    expect(Object.values(cambiosPorGrupo({ valores: { 'no.existe': 1 } })).every((n) => n === 0)).toBe(true);
  });
});

describe('vista previa antes y después', () => {
  const proyectos = proyectosAlAzar(2026, 2);

  it('sin calibración, todo queda igual', () => {
    for (const p of proyectos.slice(0, 10)) {
      const r = compararConInicial(p, BRIEF);
      expect(r.total).toBe(0);
      expect(r.antes).toEqual(r.despues);
    }
  });

  it('el resumen sale del mismo análisis que el kit', () => {
    const p = proyectos[0];
    const r = resumir(p);
    expect(Object.keys(r.colores)).toEqual(['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro']);
    for (const hex of Object.values(r.colores)) expect(hex).toMatch(/^#[0-9A-F]{6}$/i);
    expect(['sector', 'diferencia', 'equilibrio', 'atrevida']).toContain(r.recomendada);
  });

  it('marca los aspectos que cambian con la calibración', () => {
    // Llevar todas las emociones al extremo frío y firme mueve el punto de cualquier marca que haya elegido alguna.
    let c = SIN_CALIBRAR;
    for (const p of PARAMETROS.filter((x) => x.grupo === 'emociones')) c = conValor(c, p.clave, p.destino.tipo === 'punto' && p.destino.eje === 'croma' ? 0 : 1);
    const cal = resolver(c);
    const cambian = proyectos.map((p) => compararConInicial(p, cal)).filter((r) => r.cambios.punto);
    expect(cambian.length).toBeGreaterThan(proyectos.length / 2);
    for (const r of cambian) expect(r.total).toBe(ASPECTOS.filter((a) => r.cambios[a]).length);
  });

  it('las tensiones cambian al mover el corte de «alto»', () => {
    const cal = resolver(conValor(SIN_CALIBRAR, 'contradicciones.alto', 1));
    expect(proyectos.some((p) => compararConInicial(p, cal).cambios.tensiones)).toBe(true);
  });

  it('un punto movido a mano no cambia', () => {
    const p = { ...proyectos[0], objetivoManual: { x: 0.3, y: -0.2, croma: 0.6 } };
    let c = SIN_CALIBRAR;
    for (const x of PARAMETROS.filter((q) => q.grupo === 'emociones')) c = conValor(c, x.clave, x.max);
    const r = compararConInicial(p, resolver(c));
    expect(r.despues.manual).toBe(true);
    expect(r.cambios.punto).toBe(false);
  });
});
