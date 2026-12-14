import { describe, expect, it } from 'vitest';
import { colorComunDelSector, detectarContradicciones } from '../src/engine/contradictions';
import type { Arquetipo, Respuesta } from '../src/types';

const r = (preguntaId: string, valor: unknown): Respuesta => ({ preguntaId, valor, actualizada: '' });
function ids(respuestas: Respuesta[], extra: { principal?: Arquetipo; secundario?: Arquetipo; nicho?: string } = {}) {
  return detectarContradicciones({
    respuestas: Object.fromEntries(respuestas.map((x) => [x.preguntaId, x])),
    nicho: extra.nicho ?? 'restaurantes', principal: extra.principal ?? null, secundario: extra.secundario ?? null,
  }).map((c) => c.id);
}

describe('detector de contradicciones', () => {
  it('1. Exclusiva en 6 o más con precio más económico', () => {
    expect(ids([r('E2', { cercana_exclusiva: 6 }), r('D6', 'economico')])).toEqual(['lujo_accesible']);
    expect(ids([r('E2', { cercana_exclusiva: 5 }), r('D6', 'economico')])).toEqual([]);
    expect(ids([r('E2', { cercana_exclusiva: 7 }), r('D6', 'similar')])).toEqual([]);
  });
  it('2. Calma con Enérgica en 6 o más', () => {
    expect(ids([r('F1', ['calma']), r('E2', { tranquila_energica: 6 })])).toEqual(['calma_energia']);
    expect(ids([r('F1', ['calma']), r('E2', { tranquila_energica: 5 })])).toEqual([]);
  });
  it('3. Diversión con Seria en 2 o menos', () => {
    expect(ids([r('F1', ['diversion']), r('E2', { seria_divertida: 2 })])).toEqual(['diversion_seria']);
    expect(ids([r('F1', ['diversion']), r('E2', { seria_divertida: 3 })])).toEqual([]);
  });
  it('4. Destacar en 6 o más con el color más común del sector como obligatorio', () => {
    // Sin D2: el color común es el principal de la primera familia afín (restaurantes → Cercanía cálida, #ED7940).
    expect(ids([r('D3', { encajar_destacar: 6 }), r('F4', { encanta: [], obligatorio: '#ED7940', vetados: [] })])).toEqual(['destacar_color_comun']);
    expect(ids([r('D3', { encajar_destacar: 5 }), r('F4', { encanta: [], obligatorio: '#ED7940', vetados: [] })])).toEqual([]);
    // Con D2: manda el color que más se repite (aquí el verde), así que el naranja ya no choca.
    const conD2 = [r('D3', { encajar_destacar: 7 }), r('F4', { encanta: [], obligatorio: '#ED7940', vetados: [] }), r('D2', { colores: ['#1A8F3A', '#1B903B', '#ED7940'] })];
    expect(ids(conD2)).toEqual([]);
    expect(colorComunDelSector(['#1A8F3A', '#1B903B', '#ED7940'], 'restaurantes')).toEqual({ hex: '#1A8F3A', origen: 'D2' });
  });
  it('5. Trato tú o vos con tono muy formal', () => {
    expect(ids([r('G1', 'vos'), r('G2', { formal_casual: 2 })])).toEqual(['trato_formal']);
    expect(ids([r('G1', 'tu'), r('G2', { formal_casual: 1 })])).toEqual(['trato_formal']);
    expect(ids([r('G1', 'usted'), r('G2', { formal_casual: 1 })])).toEqual([]);
    expect(ids([r('G1', 'tu'), r('G2', { formal_casual: 3 })])).toEqual([]);
  });
  it('6. Arquetipos de motivaciones opuestas', () => {
    expect(ids([], { principal: 'cuidador', secundario: 'heroe' })).toEqual(['tension_arquetipos']); // estabilidad vs. riesgo
    expect(ids([], { principal: 'persona_comun', secundario: 'explorador' })).toEqual(['tension_arquetipos']); // pertenencia vs. independencia
    expect(ids([], { principal: 'cuidador', secundario: 'gobernante' })).toEqual([]);
    expect(ids([], { principal: 'sabio', secundario: 'mago' })).toEqual([]); // independencia vs. riesgo no es opuesta
  });
  it('"Aún no lo sé" no dispara reglas', () => {
    const noSe: Respuesta = { preguntaId: 'D6', valor: 'economico', noSeAun: true, actualizada: '' };
    expect(ids([r('E2', { cercana_exclusiva: 7 }), noSe])).toEqual([]);
  });
});
