import { describe, expect, it } from 'vitest';
import { PREGUNTAS } from '../src/data';
import { calcularPersonalidad, maximoDePregunta } from '../src/engine/personality';
import { razonDimension } from '../src/engine/explain';
import type { Respuesta } from '../src/types';

const r = (preguntaId: string, valor: unknown, extra: Partial<Respuesta> = {}): Respuesta => ({ preguntaId, valor, actualizada: '2026-12-14T00:00:00Z', ...extra });
const resp = (...lista: Respuesta[]) => Object.fromEntries(lista.map((x) => [x.preguntaId, x]));
const calc = (...lista: Respuesta[]) => calcularPersonalidad(PREGUNTAS, resp(...lista));
const E2 = PREGUNTAS.find((p) => p.id === 'E2')!;

describe('motor de personalidad', () => {
  it('sin respuestas todo queda neutro y no hay arquetipo', () => {
    const res = calc();
    expect(res.hayDatos).toBe(false);
    expect(Object.values(res.dimensiones).every((v) => v === 50)).toBe(true);
    expect(res.principal).toBeNull();
    expect(res.secundario).toBeNull();
  });

  it('el centro del deslizador no suma', () => {
    const res = calc(r('E2', { seria_divertida: 4, cercana_exclusiva: 4 }));
    expect(Object.values(res.dimensiones).every((v) => v === 50)).toBe(true);
  });

  it('aplica (valor − 4) / 3 y normaliza contra la suma máxima posible', () => {
    // Máximo de emoción en E2: |2| + |1| + |2| + 0 + |2| + |1| + 0 + 0 = 8.
    expect(maximoDePregunta(E2, 'personalidad', 'emocion')).toBe(8);
    expect(calc(r('E2', { seria_divertida: 7 })).dimensiones.emocion).toBeCloseTo(50 + 50 * (2 / 8));
    expect(calc(r('E2', { seria_divertida: 5 })).dimensiones.emocion).toBeCloseTo(50 + 50 * ((2 / 3) / 8));
  });

  it('el polo contrario resta: muy Divertida baja Competencia y muy Seria la sube', () => {
    // Máximo de competencia en E2: 2 (Seria) + 0 (Clásica y Moderna se cancelan) + 1 (Minimalista) + 2 (Racional) + 1 (Global) = 6.
    expect(maximoDePregunta(E2, 'personalidad', 'competencia')).toBe(6);
    const divertida = calc(r('E2', { seria_divertida: 7 }));
    expect(divertida.dimensiones.competencia).toBeCloseTo(50 - 50 * (2 / 6));
    const seria = calc(r('E2', { seria_divertida: 1 }));
    expect(seria.dimensiones.competencia).toBeCloseTo(50 + 50 * (2 / 6));
    expect(seria.dimensiones.emocion).toBeLessThan(50);
  });

  it('netea los polos que suman a la misma dimensión (Clásica y Moderna suman competencia)', () => {
    const res = calc(r('E2', { clasica_moderna: 7 }));
    expect(res.aportesDimension.competencia).toHaveLength(0);
    expect(res.dimensiones.competencia).toBe(50);
  });

  it('las palabras NUNCA de E3 restan a la mitad', () => {
    const res = calc(r('E3', { si: [], no: ['cercana'] }));
    const aporte = res.aportesDimension.sinceridad[0];
    expect(aporte).toMatchObject({ preguntaId: 'E3', contexto: 'palabraNo', valor: -0.5 });
    expect(res.dimensiones.sinceridad).toBeLessThan(50);
  });

  it('guarda cada aporte con su pregunta y explica con las tres respuestas más fuertes', () => {
    const res = calc(r('E2', { cercana_exclusiva: 1 }), r('B5', { honestidad: 'Decimos el precio antes.' }), r('G1', 'tu'));
    const aportes = res.aportesDimension.sinceridad;
    expect(aportes.map((a) => [a.preguntaId, a.etiqueta, a.valor])).toEqual([['E2', 'Cercana', 2], ['B5', 'el valor Honestidad', 1], ['G1', 'el trato tú', 0.5]]);
    // Máximo de sinceridad: E2 7 + B5 5 (cinco valores de 1) + G1 0.5 = 12.5 → 50 + 50 × 3.5 / 12.5 = 64.
    expect(res.dimensiones.sinceridad).toBeCloseTo(64);
    expect(razonDimension('sinceridad', res.dimensiones.sinceridad, aportes, 'tu').texto)
      .toBe('Sinceridad media alta porque elegiste Cercana, el valor Honestidad y el trato tú.');
    expect(razonDimension('sinceridad', res.dimensiones.sinceridad, aportes, 'usted').texto)
      .toBe('Sinceridad media alta porque eligió Cercana, el valor Honestidad y el trato tú.');
  });

  it('"Aún no lo sé" no suma ni entra en el máximo', () => {
    const res = calc(r('E2', { seria_divertida: 7 }, { noSeAun: true }));
    expect(res.hayDatos).toBe(false);
    expect(res.dimensiones.emocion).toBe(50);
  });

  it('la elección directa de E4 pesa el doble que las señales indirectas', () => {
    // Señales indirectas a favor de Bufón; E4 elige Cuidador (principal) y Sabio (secundaria).
    const res = calc(r('E2', { seria_divertida: 7, minimalista_expresiva: 7 }), r('E4', { principal: 'cuidador', secundario: 'sabio' }));
    expect(res.principal).toBe('cuidador');
    expect(res.detalle.combinado.cuidador).toBeCloseTo((2 * 1 + res.detalle.indirectoNormalizado.cuidador) / 3);
    expect(res.detalle.combinado.sabio).toBeCloseTo((2 * 0.5 + res.detalle.indirectoNormalizado.sabio) / 3);
    expect(res.aportesArquetipo.cuidador[0]).toMatchObject({ preguntaId: 'E4', contexto: 'fraseDirecta' });
  });

  it('sin E4, el arquetipo sale de las señales indirectas', () => {
    const res = calc(r('E2', { seria_divertida: 7, minimalista_expresiva: 7 }));
    expect(res.principal).toBe('bufon');
    expect(res.arquetipos.bufon).toBeGreaterThan(res.arquetipos.sabio);
  });

  it('marca los aportes que vienen de un supuesto del Exprés', () => {
    const res = calc(r('C2', ['familia'], { supuesto: true }));
    expect(res.aportesDimension.sinceridad[0]).toMatchObject({ preguntaId: 'C2', supuesto: true });
  });

  it('los puntajes quedan siempre entre 0 y 100', () => {
    const extremo = calc(
      r('E2', Object.fromEntries(E2.deslizadores!.map((d) => [d.id, 7]))),
      r('D6', 'exclusivo'), r('E3', { si: ['lujosa', 'elegante', 'sofisticada'], no: ['cercana', 'sencilla', 'honesta'] }),
    );
    for (const v of [...Object.values(extremo.dimensiones), ...Object.values(extremo.arquetipos)]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
    expect(extremo.dimensiones.sofisticacion).toBeGreaterThan(70);
  });
});
