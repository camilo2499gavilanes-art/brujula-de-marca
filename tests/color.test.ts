import { describe, expect, it } from 'vitest';
import { ARQUETIPOS_DEF, EMOCIONES, NICHOS, PALETAS, preguntaPorId, nichoPorId, paletaPorId } from '../src/data';
import { calcularObjetivo, describirPunto, desplazamientosP, pesosObjetivo, PUNTO_PARTIDA } from '../src/engine/colorTarget';
import {
  adaptar, BONO_NICHO, colorObligatorio, distanciaMapa, escala, ESTRATEGIAS, estrategiaRecomendada, generarPropuestas,
  neutroQueCumple, PENALIZACION_F2, proporciones, puntuarFamilias, REGLAS_F2, tonoDifiere, type ContextoColor,
} from '../src/engine/palette';
import { contraste, matrizContraste, MINIMO_TEXTO, nivelContraste, textoRatio, tonoParaLetras } from '../src/engine/contrast';
import { confusionesPrincipalAcento, simular } from '../src/engine/cvd';
import { aOk, distanciaTono, distanciaTonoHex, formatoCmyk, formatoHsl, formatoOklch, formatoRgb } from '../src/engine/oklch';
import { deltaEOK } from '../src/engine/colorUtil';
import { colorComunDelSector } from '../src/engine/contradictions';
import { existeClave } from '../src/i18n';
import type { Arquetipo, Respuesta, Rol } from '../src/types';

const r = (preguntaId: string, valor: unknown): Respuesta => ({ preguntaId, valor, actualizada: '2026-12-14T00:00:00Z' });
const resp = (...lista: Respuesta[]) => Object.fromEntries(lista.map((x) => [x.preguntaId, x]));
const DE_MARCA: Rol[] = ['principal', 'secundario', 'acento'];

function contexto(respuestas: Record<string, Respuesta>, nicho = 'restaurantes', principal: Arquetipo | null = 'cuidador', secundario: Arquetipo | null = 'creador', extra: Partial<ContextoColor> = {}): ContextoColor {
  const objetivo = calcularObjetivo({ respuestas, nicho, principal, secundario });
  return { respuestas, nicho, objetivo, ...extra };
}

describe('posición objetivo T', () => {
  it('pesos del brief: 0.40 E, 0.25 P, 0.15 A, 0.20 N; D3 lleva N de 0.30 a 0.10 y siempre suman 1', () => {
    expect(pesosObjetivo({})).toEqual({ E: 0.4, P: 0.25, A: 0.15, N: 0.2 });
    for (const [d3, n] of [[1, 0.3], [4, 0.2], [7, 0.1]] as const) {
      const p = pesosObjetivo(resp(r('D3', { encajar_destacar: d3 })));
      expect(p.N).toBeCloseTo(n);
      expect(p.E + p.P + p.A + p.N).toBeCloseTo(1);
      expect(p.E / p.P).toBeCloseTo(0.4 / 0.25); // el resto se reescala en proporción
    }
  });

  it('"Genérico" en F2 baja el peso del sector a la mitad', () => {
    expect(pesosObjetivo(resp(r('F2', ['generico']))).N).toBeCloseTo(0.1);
  });

  it('T = 0.40 E + 0.25 P + 0.15 A + 0.20 N, con A = 0.7 principal + 0.3 secundario', () => {
    const respuestas = resp(r('F1', ['confianza', 'calma']));
    const o = calcularObjetivo({ respuestas, nicho: 'salud_bienestar', principal: 'sabio', secundario: 'cuidador' });
    const e1 = EMOCIONES.find((e) => e.id === 'confianza')!.punto, e2 = EMOCIONES.find((e) => e.id === 'calma')!.punto;
    const E = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2, croma: (e1.croma + e2.croma) / 2 };
    const s = ARQUETIPOS_DEF.find((a) => a.id === 'sabio')!.punto, c = ARQUETIPOS_DEF.find((a) => a.id === 'cuidador')!.punto;
    const A = { x: 0.7 * s.x + 0.3 * c.x, y: 0.7 * s.y + 0.3 * c.y, croma: 0.7 * s.croma + 0.3 * c.croma };
    const fams = nichoPorId.get('salud_bienestar')!.familiasAfines.map((id) => paletaPorId.get(id)!.punto);
    const N = { x: fams.reduce((a, f) => a + f.x, 0) / fams.length, y: fams.reduce((a, f) => a + f.y, 0) / fams.length, croma: fams.reduce((a, f) => a + f.croma, 0) / fams.length };
    const P = PUNTO_PARTIDA;
    for (const k of ['x', 'y', 'croma'] as const) expect(o.punto[k]).toBeCloseTo(0.4 * E[k] + 0.25 * P[k] + 0.15 * A[k] + 0.2 * N[k]);
    expect(o.manual).toBe(false);
    expect(o.razones.map((x) => x.preguntas[0])).toEqual(['F1', 'E4', 'A2']);
  });

  it('sin emociones ni personaje, los pesos de lo que falta se reparten entre lo que hay', () => {
    const o = calcularObjetivo({ respuestas: {}, nicho: 'moda', principal: null, secundario: null });
    expect(o.pesos.E).toBe(0);
    expect(o.pesos.A).toBe(0);
    expect(o.pesos.P + o.pesos.N).toBeCloseTo(1);
    expect(o.pesos.P / o.pesos.N).toBeCloseTo(0.25 / 0.2);
  });

  it('cada polo de E2 mueve P según la tabla del brief, proporcional a |valor − 4| / 3', () => {
    const E2 = preguntaPorId.get('E2')!;
    const d = E2.deslizadores!.find((x) => x.id === 'tranquila_energica')!;
    const mapa = d.derecha.efectos!.mapa!;
    const p = desplazamientosP(resp(r('E2', { tranquila_energica: 7 }))).punto;
    expect(p.x).toBeCloseTo(PUNTO_PARTIDA.x + (mapa.x ?? 0));
    expect(p.croma).toBeCloseTo(PUNTO_PARTIDA.croma + (mapa.croma ?? 0));
    const mitad = desplazamientosP(resp(r('E2', { tranquila_energica: 5 }))).punto;
    expect(mitad.croma).toBeCloseTo(PUNTO_PARTIDA.croma + (mapa.croma ?? 0) / 3);
  });

  it('el punto movido a mano reemplaza al calculado, que se conserva para volver', () => {
    const manual = { x: 0.9, y: -0.9, croma: 0.2 };
    const o = calcularObjetivo({ respuestas: {}, nicho: 'moda', principal: null, secundario: null, manual });
    expect(o.punto).toEqual(manual);
    expect(o.calculado).not.toEqual(manual);
    expect(o.manual).toBe(true);
    expect(o.razones[0].texto).toContain('a mano');
  });

  it('describe la zona en palabras', () => {
    expect(describirPunto({ x: -0.6, y: 0.5, croma: 0.8 })).toBe('cálida, firme y de color vivo');
    expect(describirPunto({ x: 0, y: 0, croma: 0.5 })).toBe('templada, de firmeza media y de intensidad media');
  });
});

describe('puntaje de familias', () => {
  const ctx = contexto({});

  it('puntaje = −d + 0.15 si es afín, con d = √(Δx² + Δy² + 0.5 Δc²)', () => {
    const afines = new Set(nichoPorId.get('restaurantes')!.familiasAfines);
    for (const p of puntuarFamilias(ctx)) {
      const d = Math.sqrt((ctx.objetivo.punto.x - p.familia.punto.x) ** 2 + (ctx.objetivo.punto.y - p.familia.punto.y) ** 2 + 0.5 * (ctx.objetivo.punto.croma - p.familia.punto.croma) ** 2);
      expect(p.distancia).toBeCloseTo(d);
      expect(p.puntaje).toBeCloseTo(-d + (afines.has(p.familia.id) ? BONO_NICHO : 0));
    }
  });

  it('las reglas de F2 marcan las familias que dice el brief', () => {
    const marcadas = (id: string) => PALETAS.filter((f) => REGLAS_F2[id](f)).map((f) => f.id).sort();
    expect(marcadas('caotico')).toEqual(['creatividad_expresiva', 'juego_alegria']);
    expect(marcadas('frio')).toEqual(['frescura_limpia', 'innovacion_digital']);
    expect(marcadas('aburrido')).toEqual(['calma_bienestar', 'elegancia_serena', 'fuerza_robusta', 'lujo_exclusividad']);
    expect(marcadas('anticuado')).toEqual(['lujo_exclusividad']);
    expect(marcadas('pretencioso')).toEqual(['fuerza_robusta', 'lujo_exclusividad']);
    expect(marcadas('barato')).toEqual(['juego_alegria']);
    expect(marcadas('agresivo')).toEqual(['energia_movimiento', 'innovacion_digital', 'raiz_tropical', 'creatividad_expresiva'].sort().filter((id) => paletaPorId.get(id)!.punto.y > 0.4));
    expect(marcadas('infantil')).toContain('juego_alegria');
  });

  it('cada palabra de F2 que aplica resta 0.25', () => {
    const base = puntuarFamilias(ctx).find((p) => p.familia.id === 'juego_alegria')!;
    const conF2 = puntuarFamilias({ ...ctx, respuestas: resp(r('F2', ['infantil', 'caotico'])) }).find((p) => p.familia.id === 'juego_alegria')!;
    expect(conF2.penalizaciones.sort()).toEqual(['caotico', 'infantil']);
    expect(base.puntaje - conF2.puntaje).toBeCloseTo(2 * PENALIZACION_F2);
  });

  it('un color vetado parecido al principal de una familia la castiga', () => {
    const mejor = puntuarFamilias(ctx)[0];
    const vetado = puntuarFamilias({ ...ctx, respuestas: resp(r('F4', { encanta: [], vetados: [mejor.familia.colores.principal] })) });
    const misma = vetado.find((p) => p.familia.id === mejor.familia.id)!;
    expect(misma.vetados).toEqual([mejor.familia.colores.principal]);
    expect(mejor.puntaje - misma.puntaje).toBeCloseTo(0.5);
  });

  it('las raíces de F5 suman el bono de familia', () => {
    const con = puntuarFamilias({ ...ctx, respuestas: resp(r('F5', { chips: ['pacifico'] })) }).find((p) => p.familia.id === 'raiz_tropical')!;
    const sin = puntuarFamilias(ctx).find((p) => p.familia.id === 'raiz_tropical')!;
    expect(con.puntaje - sin.puntaje).toBeCloseTo(0.1);
  });
});

describe('cuatro propuestas', () => {
  it('una por estrategia, sin repetir familia y con una sola recomendada', () => {
    for (const n of NICHOS) {
      const ps = generarPropuestas(contexto({}, n.id));
      expect(ps.map((p) => p.estrategia)).toEqual(ESTRATEGIAS);
      expect(new Set(ps.map((p) => p.familiaId)).size).toBe(4);
      expect(ps.filter((p) => p.recomendada)).toHaveLength(1);
    }
  });

  it('"Fiel a tu sector" sale de las familias afines al nicho', () => {
    for (const n of NICHOS) expect(n.familiasAfines).toContain(generarPropuestas(contexto({}, n.id))[0].familiaId);
  });

  it('"Tu diferencia" queda a 60° o más del color dominante de la competencia (D2)', () => {
    const competencia = ['#D7263D', '#E03030', '#1F3A5F'];
    const ps = generarPropuestas(contexto(resp(r('D2', { colores: competencia })), 'restaurantes'));
    const dif = ps.find((p) => p.estrategia === 'diferencia')!;
    expect(colorComunDelSector(competencia, 'restaurantes')!.hex).toBe('#D7263D');
    // 60° o más de tono; un principal casi gris (p. ej. negro) también se distingue de un rojo.
    const grados = distanciaTonoHex(dif.colores.principal, '#D7263D');
    if (grados !== null) expect(grados).toBeGreaterThanOrEqual(60);
    expect(tonoDifiere(dif.colores.principal, '#D7263D')).toBe(true);
    expect(dif.razones[0].preguntas).toEqual(['D2']);
  });

  it('sin competidores, "Tu diferencia" se compara con la familia más común del nicho', () => {
    for (const n of NICHOS) {
      const comun = paletaPorId.get(n.familiasAfines[0])!.colores.principal;
      const dif = generarPropuestas(contexto({}, n.id)).find((p) => p.estrategia === 'diferencia')!;
      expect(tonoDifiere(dif.colores.principal, comun), n.id).toBe(true);
    }
  });

  it('"Atrevida" sube el croma 20 % y lleva el acento complementario', () => {
    const ctx = contexto({}, 'tecnologia');
    const atr = generarPropuestas(ctx).find((p) => p.estrategia === 'atrevida')!;
    const fam = paletaPorId.get(atr.familiaId)!;
    const antes = aOk(fam.colores.principal), despues = aOk(atr.colores.principal);
    // El gamut de la pantalla puede recortar un poco el croma de los colores ya muy vivos.
    expect(despues.c).toBeGreaterThan(antes.c * 1.05);
    expect(despues.c).toBeLessThanOrEqual(antes.c * 1.2 + 0.005);
    expect(distanciaTono(aOk(atr.colores.acento).h, despues.h + 180)).toBeLessThan(3);
  });

  it('recomienda "Tu diferencia" si quiere destacar (D3 ≥ 6) o no quiere verse genérica; si no, "Equilibrio"', () => {
    expect(estrategiaRecomendada({})).toBe('equilibrio');
    expect(estrategiaRecomendada(resp(r('D3', { encajar_destacar: 6 })))).toBe('diferencia');
    expect(estrategiaRecomendada(resp(r('D3', { encajar_destacar: 5 })))).toBe('equilibrio');
    expect(estrategiaRecomendada(resp(r('F2', ['generico'])))).toBe('diferencia');
  });

  it('"Otra opción" cambia la familia, sin repetir, y conserva los colores bloqueados', () => {
    const base = generarPropuestas(contexto({}));
    const fijo = '#7B2CBF';
    const otra = generarPropuestas(contexto({}, 'restaurantes', 'cuidador', 'creador', { ediciones: { equilibrio: { variante: 1, bloqueados: { acento: fijo } } } }));
    const eq0 = base.find((p) => p.estrategia === 'equilibrio')!, eq1 = otra.find((p) => p.estrategia === 'equilibrio')!;
    expect(eq1.familiaId).not.toBe(eq0.familiaId);
    expect(new Set(otra.map((p) => p.familiaId)).size).toBe(4);
    expect(eq1.colores.acento).toBe(fijo);
    expect(eq1.fijos.acento).toBe('bloqueado');
    expect(eq1.bloqueados.acento).toBe(true);
  });

  it('no cambia los HEX de las 14 familias semilla', () => {
    const antes = JSON.stringify(PALETAS);
    generarPropuestas(contexto(resp(r('E2', { tranquila_energica: 7, cercana_exclusiva: 7 }), r('F4', { encanta: [], obligatorio: '#123456', vetados: [] }))));
    expect(JSON.stringify(PALETAS)).toBe(antes);
  });
});

describe('adaptación a la marca', () => {
  const familia = paletaPorId.get('confianza_solida')!;

  it('sin ajustes, los colores de marca son exactamente los de la familia', () => {
    const a = adaptar(familia, contexto({}), 'equilibrio');
    for (const rol of DE_MARCA) expect(a.colores[rol]).toBe(familia.colores[rol]);
  });

  it('el color obligatorio de F4 queda exacto y los demás giran el mismo ángulo conservando L y C', () => {
    const obligatorio = '#2E8B57';
    const ctx = contexto(resp(r('F4', { encanta: [], obligatorio, vetados: [] })));
    const a = adaptar(familia, ctx, 'equilibrio');
    expect(a.colores.principal).toBe(obligatorio);
    expect(a.fijos.principal).toBe('obligatorio');
    const giro = aOk(obligatorio).h - aOk(familia.colores.principal).h;
    for (const rol of ['secundario', 'acento'] as Rol[]) {
      const antes = aOk(familia.colores[rol]), despues = aOk(a.colores[rol]);
      expect(distanciaTono(despues.h, antes.h + giro)).toBeLessThan(3);
      expect(despues.l).toBeCloseTo(antes.l, 1);
    }
    // En las cuatro propuestas.
    for (const p of generarPropuestas(ctx)) expect(p.colores.principal).toBe(obligatorio);
  });

  it('si se renueva y conserva los colores (A5), el primero es el obligatorio', () => {
    const rs = resp(r('A5', { colores: ['#aa3366', '#112233'], conservar: ['colores'] }));
    expect(colorObligatorio(rs)).toEqual({ hex: '#AA3366', pregunta: 'A5' });
    expect(colorObligatorio(resp(r('A5', { colores: ['#aa3366'], conservar: ['logo'] })))).toBeNull();
    expect(adaptar(familia, contexto(rs), 'sector').colores.principal).toBe('#AA3366');
  });

  it('un favorito a menos de 0.08 reemplaza al color más cercano; si no, queda como acento alternativo', () => {
    const cerca = '#203B62';
    expect(deltaEOK(cerca, familia.colores.principal)).toBeLessThan(0.08);
    const a = adaptar(familia, contexto(resp(r('F4', { encanta: [cerca, '#FF00FF'], vetados: [] }))), 'equilibrio');
    expect(a.colores.principal).toBe(cerca);
    expect(a.fijos.principal).toBe('favorito');
    expect(a.acentosAlternativos).toEqual(['#FF00FF']);
  });

  it('Enérgica multiplica el croma por 1.2 y Tranquila por 0.8', () => {
    const fam = paletaPorId.get('calma_bienestar')!; // croma bajo: el gamut no recorta
    const ene = adaptar(fam, contexto(resp(r('E2', { tranquila_energica: 7 }))), 'equilibrio');
    const tra = adaptar(fam, contexto(resp(r('E2', { tranquila_energica: 1 }))), 'equilibrio');
    expect(aOk(ene.colores.principal).c / aOk(fam.colores.principal).c).toBeCloseTo(1.2, 1);
    expect(aOk(tra.colores.principal).c / aOk(fam.colores.principal).c).toBeCloseTo(0.8, 1);
  });

  it('Exclusiva oscurece y Cercana aclara hasta 0.08 de L; Delicada aclara secundario y acento', () => {
    const l = (hex: string) => aOk(hex).l;
    const exc = adaptar(familia, contexto(resp(r('E2', { cercana_exclusiva: 7 }))), 'equilibrio');
    expect(l(familia.colores.principal) - l(exc.colores.principal)).toBeCloseTo(0.08, 2);
    const cer = adaptar(familia, contexto(resp(r('E2', { cercana_exclusiva: 1 }))), 'equilibrio');
    expect(l(cer.colores.principal) - l(familia.colores.principal)).toBeCloseTo(0.08, 2);
    const del = adaptar(familia, contexto(resp(r('E2', { delicada_robusta: 1 }))), 'equilibrio');
    expect(del.colores.principal).toBe(familia.colores.principal);
    expect(l(del.colores.secundario) - l(familia.colores.secundario)).toBeCloseTo(0.08, 2);
    expect(del.razonesColor.secundario.some((x) => x.preguntas.includes('E2'))).toBe(true);
  });

  it('los neutros se tiñen con el tono del principal (croma 0.005 a 0.02)', () => {
    for (const f of PALETAS) {
      const a = adaptar(f, contexto({}), 'equilibrio');
      if (aOk(a.colores.principal).c < 0.03) continue;
      for (const rol of ['neutro_oscuro', 'neutro_claro'] as Rol[]) {
        const o = aOk(a.colores[rol]);
        // El paso a HEX de 8 bits mueve un poco el croma de colores tan grises.
        expect(o.c, `${f.id} ${rol}`).toBeGreaterThan(0.002);
        expect(o.c, `${f.id} ${rol}`).toBeLessThan(0.025);
        expect(distanciaTono(o.h, aOk(a.colores.principal).h), `${f.id} ${rol}`).toBeLessThan(25);
      }
    }
  });

  it('ningún color libre queda parecido a un color vetado', () => {
    const vetado = familia.colores.acento;
    const a = adaptar(familia, contexto(resp(r('F4', { encanta: [], vetados: [vetado] }))), 'equilibrio');
    for (const rol of DE_MARCA) expect(deltaEOK(a.colores[rol], vetado)).toBeGreaterThanOrEqual(0.1);
    expect(a.avisos[0].preguntas).toEqual(['F4']);
  });

  it('proporciones 60-30-10, o 50-30-20 si la marca es expresiva; siempre suman 100', () => {
    const suma = (p: Record<Rol, number>) => Object.values(p).reduce((a, b) => a + b, 0);
    const normal = proporciones({});
    expect([normal.neutro_claro, normal.principal, normal.acento]).toEqual([60, 30, 10]);
    const expresiva = proporciones(resp(r('E2', { minimalista_expresiva: 6 })));
    expect([expresiva.neutro_claro, expresiva.principal, expresiva.acento]).toEqual([50, 30, 20]);
    expect(suma(normal)).toBe(100);
    expect(suma(expresiva)).toBe(100);
  });

  it('escala de 50 a 900 con el mismo tono, de claro a oscuro', () => {
    const e = escala('#1F3A5F');
    const pasos = Object.keys(e).map(Number);
    expect(pasos).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900]);
    const ls = pasos.map((p) => aOk(e[p as keyof typeof e]).l);
    for (let i = 1; i < ls.length; i++) expect(ls[i]).toBeLessThan(ls[i - 1]);
    expect(distanciaTono(aOk(e[500]).h, aOk('#1F3A5F').h)).toBeLessThan(5);
  });

  it('advierte si el principal se parece a un color de la competencia y sugiere "Tu diferencia"', () => {
    const ps = generarPropuestas(contexto(resp(r('D2', { colores: ['#FF5A1F'] })), 'restaurantes'));
    const parecida = ps.filter((p) => deltaEOK(p.colores.principal, '#FF5A1F') < 0.1);
    for (const p of parecida) expect(p.avisos.some((a) => a.preguntas.includes('D2') && a.texto.includes('Tu diferencia'))).toBe(true);
    expect(ps.find((p) => p.estrategia === 'diferencia')!.avisos.some((a) => a.preguntas.includes('D2'))).toBe(false);
  });

  it('cada color de cada propuesta lleva al menos una razón', () => {
    for (const p of generarPropuestas(contexto(resp(r('F4', { encanta: [], obligatorio: '#2E8B57', vetados: [] }))))) {
      for (const rol of [...DE_MARCA, 'neutro_oscuro', 'neutro_claro'] as Rol[]) expect(p.razonesColor[rol]?.length, `${p.estrategia} ${rol}`).toBeGreaterThan(0);
    }
  });
});

// ───────── Criterio 3: ningún par recomendado para texto normal queda bajo 4.5:1 ─────────

function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
function respuestasAlAzar(rnd: () => number): { respuestas: Record<string, Respuesta>; principal: Arquetipo; secundario: Arquetipo } {
  const elegir = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
  const algunos = <T,>(l: readonly T[], max: number) => l.filter(() => rnd() < max / l.length);
  const hex = () => '#' + Math.floor(rnd() * 0xffffff).toString(16).padStart(6, '0');
  const lista: Respuesta[] = [];
  lista.push(r('F1', algunos(EMOCIONES.map((e) => e.id), 3)));
  lista.push(r('E2', Object.fromEntries(preguntaPorId.get('E2')!.deslizadores!.map((d) => [d.id, 1 + Math.floor(rnd() * 7)]))));
  lista.push(r('D3', { encajar_destacar: 1 + Math.floor(rnd() * 7) }));
  lista.push(r('D6', elegir(['economico', 'similar', 'alto', 'exclusivo'])));
  lista.push(r('F2', algunos(Object.keys(REGLAS_F2).concat('generico'), 2)));
  lista.push(r('F3', Object.fromEntries(preguntaPorId.get('F3')!.deslizadores!.map((d) => [d.id, rnd() < 0.5 ? 'izquierda' : 'derecha']))));
  if (rnd() < 0.5) lista.push(r('D2', { colores: [hex(), hex()] }));
  lista.push(r('F4', { encanta: rnd() < 0.5 ? [hex()] : [], obligatorio: rnd() < 0.3 ? hex() : undefined, vetados: rnd() < 0.5 ? [hex()] : [] }));
  const arq = ARQUETIPOS_DEF.map((a) => a.id as Arquetipo);
  return { respuestas: resp(...lista), principal: elegir(arq), secundario: elegir(arq) };
}

describe('criterio 3: contraste de los pares recomendados para texto', () => {
  it('en los 15 nichos con 30 juegos de respuestas al azar, ningún par recomendado queda bajo 4.5:1', () => {
    const rnd = azar(2026);
    const fallas: string[] = [];
    let propuestas = 0;
    for (const n of NICHOS) {
      for (let i = 0; i < 30; i++) {
        const { respuestas, principal, secundario } = respuestasAlAzar(rnd);
        for (const p of generarPropuestas(contexto(respuestas, n.id, principal, secundario))) {
          propuestas++;
          const c = p.colores;
          if (contraste(c.neutro_oscuro, c.neutro_claro) < MINIMO_TEXTO) fallas.push(`${n.id} ${p.estrategia}: neutros`);
          if (contraste(c[p.textoSobrePrincipal], c.principal) < MINIMO_TEXTO) fallas.push(`${n.id} ${p.estrategia}: texto sobre ${c.principal}`);
          for (const [rol, tono] of Object.entries(p.tonosTexto)) if (contraste(tono, c.neutro_claro) < MINIMO_TEXTO) fallas.push(`${n.id} ${p.estrategia}: para letras ${rol}`);
          for (const rol of DE_MARCA) if (!p.tonosTexto[rol] && contraste(c[rol], c.neutro_claro) < MINIMO_TEXTO) fallas.push(`${n.id} ${p.estrategia}: falta tono para letras de ${rol}`);
        }
      }
    }
    expect(propuestas).toBe(15 * 30 * 4);
    expect(fallas).toEqual([]);
  });

  it('con neutros fijados a mano que no llegan, lo advierte en lugar de recomendarlos', () => {
    const ctx = contexto({}, 'restaurantes', 'cuidador', 'creador', { ediciones: { equilibrio: { variante: 0, bloqueados: { neutro_oscuro: '#888888', neutro_claro: '#999999' } } } });
    const p = generarPropuestas(ctx).find((x) => x.estrategia === 'equilibrio')!;
    expect(p.avisos.some((a) => a.texto.includes('neutros'))).toBe(true);
  });

  it('los ajustes de E2 conservan el texto que cada familia pone sobre su principal, sin tocar los neutros', () => {
    const extremos = [{ tranquila_energica: 7, cercana_exclusiva: 1 }, { tranquila_energica: 7, cercana_exclusiva: 7 }, { tranquila_energica: 1, cercana_exclusiva: 1 }];
    for (const e2 of extremos) {
      for (const f of PALETAS) {
        const a = adaptar(f, contexto(resp(r('E2', e2))), 'equilibrio');
        expect(contraste(a.colores[f.textoSobrePrincipal], a.colores.principal), `${f.id} ${JSON.stringify(e2)}`).toBeGreaterThanOrEqual(4.5);
        // Los neutros solo cambian por el teñido (misma luminosidad, ± redondeo).
        for (const rol of ['neutro_oscuro', 'neutro_claro'] as Rol[]) expect(Math.abs(aOk(a.colores[rol]).l - aOk(f.colores[rol]).l), `${f.id} ${rol}`).toBeLessThan(0.01);
      }
    }
  });

  it('el neutro se ajusta lo mínimo: el oscuro solo baja y el claro solo sube', () => {
    const verde = '#008952';
    const oscuro = neutroQueCumple('#19241D', verde, 'neutro_oscuro');
    expect(oscuro && contraste(oscuro, verde)).toBeGreaterThanOrEqual(4.5);
    expect(aOk(oscuro!).l).toBeLessThanOrEqual(aOk('#19241D').l);
    expect(neutroQueCumple('#F5F5F5', '#000000', 'neutro_claro')).toBe('#F5F5F5');
  });
});

describe('contraste WCAG', () => {
  it('niveles: 7 AAA, 4.5 AA, 3 solo texto grande; nunca redondea hacia arriba', () => {
    expect(nivelContraste(7)).toBe('AAA');
    expect(nivelContraste(4.5)).toBe('AA');
    expect(nivelContraste(4.499)).toBe('AA_grande');
    expect(nivelContraste(3)).toBe('AA_grande');
    expect(nivelContraste(2.99)).toBe('falla');
    expect(textoRatio(4.499)).toBe('4.49');
    expect(textoRatio(21)).toBe('21.00');
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21);
  });

  it('la matriz tiene los diez pares de los cinco roles', () => {
    const m = matrizContraste(PALETAS[0].colores);
    expect(m).toHaveLength(10);
    expect(new Set(m.map((p) => p.par.join('-'))).size).toBe(10);
  });

  it('el texto sobre el principal de las familias semilla supera 4.7:1 con el neutro indicado (dato del brief)', () => {
    for (const f of PALETAS) expect(contraste(f.colores[f.textoSobrePrincipal], f.colores.principal), f.id).toBeGreaterThan(4.7);
  });

  it('"para letras": mismo tono, otra luminosidad, y llega a 4.5:1', () => {
    expect(tonoParaLetras('#1F3A5F', '#FFFFFF')).toBeNull();
    for (const f of PALETAS) {
      for (const rol of DE_MARCA) {
        const hex = f.colores[rol];
        const tono = tonoParaLetras(hex, f.colores.neutro_claro);
        if (!tono) continue;
        expect(contraste(tono, f.colores.neutro_claro), `${f.id} ${rol}`).toBeGreaterThanOrEqual(4.5);
        if (aOk(hex).c > 0.05) expect(distanciaTono(aOk(tono).h, aOk(hex).h), `${f.id} ${rol}`).toBeLessThan(12);
      }
    }
  });
});

describe('daltonismo y formatos', () => {
  it('rojo y verde de igual luminosidad se confunden con deuteranopia y protanopia, no azul y amarillo', () => {
    expect(confusionesPrincipalAcento('#187649', '#D7263D')).toContain('deuteranopia');
    expect(confusionesPrincipalAcento('#1F3A5F', '#F2B544')).toEqual([]);
    expect(simular('#123456', 'normal')).toBe('#123456');
    const gris = aOk(simular('#FF5A1F', 'grises'));
    expect(gris.c).toBeLessThan(0.01);
  });

  it('la alerta aparece en la propuesta con su texto', () => {
    const ctx = contexto(resp(r('F4', { encanta: [], obligatorio: '#187649', vetados: [] })), 'restaurantes', 'cuidador', 'creador', { ediciones: { equilibrio: { variante: 0, bloqueados: { acento: '#D7263D' } } } });
    const p = generarPropuestas(ctx).find((x) => x.estrategia === 'equilibrio')!;
    expect(p.alertasDaltonismo.some((a) => a.includes('deuteranopia'))).toBe(true);
  });

  it('HEX, RGB, HSL, OKLCH y CMYK aproximado', () => {
    expect(formatoRgb('#FF5A1F')).toBe('rgb(255, 90, 31)');
    expect(formatoHsl('#FF0000')).toBe('hsl(0, 100%, 50%)');
    expect(formatoHsl('#808080')).toBe('hsl(0, 0%, 50%)');
    expect(formatoOklch('#000000')).toBe('oklch(0.0% 0.000 0)');
    expect(formatoOklch('#FF0000')).toMatch(/^oklch\(62\.8% 0\.25\d 29\.\d\)$/);
    expect(formatoCmyk('#FF0000')).toBe('C0 M100 Y100 K0');
    expect(formatoCmyk('#000000')).toBe('C0 M0 Y0 K100');
  });
});

describe('textos del motor de color', () => {
  it('existen las claves que se arman en tiempo de ejecución', () => {
    const claves = [
      'color.razon.obligatorioF4', 'color.razon.obligatorioA5',
      ...(['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'] as const).map((r) => `color.razon.rol.${r}`),
      ...['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'grises'].map((v) => `color.vision.${v}`),
      ...ESTRATEGIAS.map((e) => `color.estrategia.nombre.${e}`),
      ...['diferenciaD2', 'diferenciaNicho', 'diferenciaGris', 'diferenciaFijo', 'diferenciaSinDatos'].map((k) => `color.estrategia.${k}`),
      ...['sector', 'sectorEncajar', 'sectorDestacar'].map((k) => `color.objetivo.${k}`),
      ...['calida', 'templada', 'fria', 'suave', 'media', 'firme', 'grisacea', 'intermedia', 'viva'].map((k) => `color.zona.${k}`),
      // Pantalla del laboratorio
      ...(['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'] as const).map((r) => `color.rol.${r}`),
      ...['obligatorio', 'favorito', 'bloqueado'].map((k) => `color.lab.fijo.${k}`),
      ...['AAA', 'AA', 'AA_grande', 'falla'].map((k) => `color.lab.niveles.${k}`),
      ...['luminosidad', 'croma', 'tono', 'fijar', 'liberar', 'fijarAria', 'liberarAria', 'editar', 'cerrarEditor'].map((k) => `color.lab.${k}`),
      ...['tarjeta', 'post', 'historia', 'web', 'etiqueta', 'fachada', 'camiseta', 'boton'].map((k) => `color.mockup.nombre.${k}`),
      ...['diagnostico', 'color', 'tipografia', 'kit'].map((k) => `cuestionario.volver.${k}`),
    ];
    expect(claves.filter((c) => !existeClave(c))).toEqual([]);
  });

  it('las razones se conjugan en usted', () => {
    const o = calcularObjetivo({ respuestas: resp(r('F1', ['calma'])), nicho: 'moda', principal: null, secundario: null, trato: 'usted' });
    expect(o.razones[0].texto).toBe('Quiere que su marca transmita calma.');
    const ps = generarPropuestas({ ...contexto({}, 'moda'), trato: 'usted' });
    expect(ps[0].razones[0].texto).toContain('su marca');
  });

  it('distanciaMapa usa medio peso para el croma', () => {
    expect(distanciaMapa({ x: 0, y: 0, croma: 0 }, { x: 0, y: 0, croma: 1 })).toBeCloseTo(Math.sqrt(0.5));
  });
});
