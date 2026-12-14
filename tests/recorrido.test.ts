import { describe, expect, it } from 'vitest';
import { PREGUNTAS } from '../src/data';
import { calcularAvance, preguntasDelRecorrido, tieneValor, validarRespuesta } from '../src/engine/recorrido';
import { idsSupuestos, respuestasEfectivas } from '../src/engine/defaults';
import type { Duracion, Respuesta } from '../src/types';

const r = (preguntaId: string, valor: unknown, extra: Partial<Respuesta> = {}): Respuesta => ({ preguntaId, valor, actualizada: '', ...extra });
const proyecto = (duracion: Duracion, respuestas: Respuesta[] = [], nicho = 'restaurantes') => ({ duracion, nicho, respuestas: Object.fromEntries(respuestas.map((x) => [x.preguntaId, x])) });
const q = (id: string) => PREGUNTAS.find((p) => p.id === id)!;

describe('recorrido', () => {
  it('Exprés tiene 20 preguntas; con "renovar" suma A5', () => {
    expect(preguntasDelRecorrido(proyecto('expres'), PREGUNTAS)).toHaveLength(20);
    expect(preguntasDelRecorrido(proyecto('expres', [r('A3', 'renovar')]), PREGUNTAS).map((p) => p.id)).toContain('A5');
  });
  it('Completo tiene 41; sin A5 cuando la marca es una idea', () => {
    expect(preguntasDelRecorrido(proyecto('completo'), PREGUNTAS)).toHaveLength(41);
    expect(preguntasDelRecorrido(proyecto('completo', [r('A3', 'idea')]), PREGUNTAS)).toHaveLength(40);
  });
  it('reconoce respuestas vacías y llenas según el tipo', () => {
    expect(tieneValor(q('A1'), { texto: '', sinNombre: false })).toBe(false);
    expect(tieneValor(q('A1'), { texto: '', sinNombre: true })).toBe(true);
    expect(tieneValor(q('B1'), '   ')).toBe(false);
    expect(tieneValor(q('H3'), [])).toBe(true); // "ninguna" guardada a propósito
    expect(tieneValor(q('F1'), [])).toBe(false);
    expect(tieneValor(q('E4'), { secundario: 'sabio' })).toBe(false);
    expect(tieneValor(q('D1'), { competidores: [{ nombre: ' ', bien: '', mal: '' }] })).toBe(false);
  });
  it('el avance cuenta por bloque e incluye "Aún no lo sé"', () => {
    const a = calcularAvance(proyecto('expres', [r('A1', { texto: 'Sazón', sinNombre: false }), r('B1', '', { noSeAun: true })]), PREGUNTAS);
    expect(a.respondidas).toBe(2);
    expect(a.total).toBe(20);
    expect(a.porBloque.A).toEqual({ respondidas: 1, total: 3 });
    expect(a.porBloque.B).toEqual({ respondidas: 1, total: 4 });
  });
});

describe('validaciones', () => {
  it('un valor sin su frase no se acepta', () => {
    const v = validarRespuesta(q('B5'), { honestidad: 'Decimos el precio antes.', calidad: '', alegria: 'Música en el local.' });
    expect(v).toEqual([{ tipo: 'error', clave: 'validacion.valorSinFrase', datos: { valor: 'Calidad', id: 'calidad' } }]);
  });
  it('pide al menos 3 valores', () => {
    expect(validarRespuesta(q('B5'), { honestidad: 'x' })[0]).toMatchObject({ tipo: 'error', clave: 'validacion.valoresMinimo' });
  });
  it('avisa (sin bloquear) si faltan palabras o la frase secundaria', () => {
    expect(validarRespuesta(q('E3'), { si: ['cercana'], no: [] })[0]).toMatchObject({ tipo: 'aviso' });
    expect(validarRespuesta(q('E4'), { principal: 'sabio' })[0]).toMatchObject({ tipo: 'aviso', clave: 'validacion.faltaSecundaria' });
  });
});

describe('supuestos del Exprés', () => {
  it('las preguntas fuera de Exprés toman el valor del nicho y quedan marcadas', () => {
    const ef = respuestasEfectivas(proyecto('expres', [], 'servicios_profesionales'), PREGUNTAS);
    expect(ef.G2).toMatchObject({ supuesto: true, valor: { seria_humor: 2, formal_casual: 3, respetuosa_irreverente: 2, sobria_entusiasta: 3 } });
    expect(ef.C7).toMatchObject({ supuesto: true, valor: 'misma' });
    expect(ef.B2).toBeUndefined(); // texto libre: sin supuesto, queda pendiente
    expect(idsSupuestos(ef)).toContain('C2');
  });
  it('usan el valor general cuando el nicho no tiene uno propio', () => {
    expect(respuestasEfectivas(proyecto('expres', [], 'mascotas'), PREGUNTAS).H2.valor).toEqual(['canva', 'imprenta']);
  });
  it('no reemplazan respuestas reales ni un "Aún no lo sé"', () => {
    const ef = respuestasEfectivas(proyecto('expres', [r('C7', 'distintas'), r('G2', null, { noSeAun: true })]), PREGUNTAS);
    expect(ef.C7).toMatchObject({ valor: 'distintas' });
    expect(ef.C7.supuesto).toBeUndefined();
    expect(ef.G2.noSeAun).toBe(true);
  });
  it('en Completo no hay supuestos', () => {
    expect(idsSupuestos(respuestasEfectivas(proyecto('completo'), PREGUNTAS))).toEqual([]);
  });
});
