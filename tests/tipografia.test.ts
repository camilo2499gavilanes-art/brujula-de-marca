import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARACTER_FAMILIA, FUENTES, NICHOS, PALETAS, PAR_LEGIBILIDAD, fuentePorNombre } from '../src/data';
import { calcularObjetivo } from '../src/engine/colorTarget';
import { generarPropuestas, propuestaActiva } from '../src/engine/palette';
import {
  BASE_PT, BASE_PX, escalaTipografica, FRASE_PRUEBA, parActivo, proponerPares, publicoMayor, RAZON_ESCALA, viveEnSenaletica,
} from '../src/engine/typography';
import { CARGADORES } from '../src/features/typography/cargadores';
import { esFuenteDeMarca } from '../scripts/sinConexion';
import type { Arquetipo, Respuesta } from '../src/types';

const r = (preguntaId: string, valor: unknown): Respuesta => ({ preguntaId, valor, actualizada: '2026-12-14T00:00:00Z' });
const resp = (...lista: Respuesta[]) => Object.fromEntries(lista.map((x) => [x.preguntaId, x]));

function pares(respuestas: Record<string, Respuesta>, nicho = 'restaurantes', elegida?: string, principal: Arquetipo = 'cuidador') {
  const objetivo = calcularObjetivo({ respuestas, nicho, principal, secundario: 'creador' });
  const propuestas = generarPropuestas({ respuestas, nicho, objetivo });
  const activa = propuestaActiva(propuestas, elegida);
  return { lista: proponerPares({ propuestas, activa, objetivo: objetivo.punto, respuestas }), activa, objetivo };
}

describe('datos de fuentes', () => {
  it('cada fuente de la tabla del brief existe en fonts.json, con carácter para las 14 familias', () => {
    for (const f of PALETAS) {
      expect(fuentePorNombre.has(f.tipografia.titulos), f.tipografia.titulos).toBe(true);
      expect(fuentePorNombre.has(f.tipografia.texto), f.tipografia.texto).toBe(true);
      expect(CARACTER_FAMILIA[f.id], f.id).toBeTruthy();
    }
    expect(fuentePorNombre.has(PAR_LEGIBILIDAD.titulos) && fuentePorNombre.has(PAR_LEGIBILIDAD.texto)).toBe(true);
  });

  it('el carácter de cada familia es el de la tabla del brief', () => {
    const brief = readFileSync(new URL('../BRIEF.md', import.meta.url), 'utf8');
    for (const f of PALETAS) {
      const fila = new RegExp(`\\| ${f.nombre} \\| ${f.tipografia.titulos} \\| ${f.tipografia.texto} \\| ${CARACTER_FAMILIA[f.id]} \\|`);
      expect(fila.test(brief), f.nombre).toBe(true);
    }
  });

  it('cada fuente y peso tiene su cargador bajo demanda y su archivo en el paquete instalado', () => {
    for (const f of FUENTES) {
      const pesos = new Set([f.pesoTitulo, ...f.pesosTexto]);
      for (const p of pesos) {
        expect(CARGADORES[f.nombre]?.[p], `${f.nombre} ${p}`).toBeTypeOf('function');
        expect(() => readFileSync(new URL(`../node_modules/@fontsource/${f.paquete}/latin-${p}.css`, import.meta.url)), `${f.paquete} ${p}`).not.toThrow();
      }
      expect(Math.min(...pesos), `${f.nombre}: nada de pesos finos`).toBeGreaterThanOrEqual(400);
    }
    expect(Object.keys(CARGADORES).sort()).toEqual(FUENTES.map((f) => f.nombre).sort());
  });

  it('todas tienen licencia abierta OFL (uso comercial permitido)', () => {
    for (const f of FUENTES) {
      const pkg = JSON.parse(readFileSync(new URL(`../node_modules/@fontsource/${f.paquete}/package.json`, import.meta.url), 'utf8'));
      expect(pkg.license, f.paquete).toBe('OFL-1.1');
    }
  });

  it('las fuentes de marca no van en la precarga del modo sin conexión, pero Inter de la app sí', () => {
    expect(esFuenteDeMarca('assets/lora-latin-400-normal-abc.woff2')).toBe(true);
    expect(esFuenteDeMarca('assets/inter-latin-400-normal-abc.woff')).toBe(true);
    expect(esFuenteDeMarca('assets/inter-latin-wght-normal-abc.woff2')).toBe(false);
    expect(esFuenteDeMarca('assets/index-abc.js')).toBe(false);
  });
});

describe('tres pares tipográficos', () => {
  it('el primero es el de la familia de la propuesta activa; los tres son distintos', () => {
    for (const n of NICHOS) {
      const { lista, activa } = pares({}, n.id);
      expect(lista).toHaveLength(3);
      const familia = PALETAS.find((f) => f.id === activa.familiaId)!;
      expect(lista[0]).toMatchObject({ tipo: 'paleta', ...familia.tipografia });
      expect(new Set(lista.map((p) => `${p.titulos}|${p.texto}`)).size, n.id).toBe(3);
      for (const p of lista) expect(p.razones.length && p.razones.every((x) => x.texto), n.id).toBeTruthy();
    }
  });

  it('cambiar la propuesta elegida cambia el primer par', () => {
    const a = pares({}, 'restaurantes', 'sector');
    const b = pares({}, 'restaurantes', 'atrevida');
    expect(a.activa.familiaId).not.toBe(b.activa.familiaId);
    expect(a.lista[0].familiaId).toBe(a.activa.familiaId);
    expect(b.lista[0].familiaId).toBe(b.activa.familiaId);
  });

  it('el segundo es la familia más cercana al punto de la marca, sin contar la de la paleta', () => {
    const { lista, activa, objetivo } = pares({});
    const d = (f: (typeof PALETAS)[number]) => Math.hypot(f.punto.x - objetivo.punto.x, f.punto.y - objetivo.punto.y, Math.SQRT1_2 * (f.punto.croma - objetivo.punto.croma));
    const cercana = PALETAS.filter((f) => f.id !== activa.familiaId).sort((a, b) => d(a) - d(b))[0];
    expect(lista[1].familiaId).toBe(cercana.id);
  });

  it('con público de 55+ (C1) o señalética en primer lugar (H1), el tercero es Inter + Source Serif 4', () => {
    for (const rango of ['r55_64', 'r65']) {
      const respuestas = resp(r('C1', { rangos: ['r45_54', rango], texto: '' }));
      expect(publicoMayor(respuestas)).toBe(true);
      const { lista } = pares(respuestas);
      expect(lista[2]).toMatchObject({ tipo: 'legibilidad', titulos: 'Inter', texto: 'Source Serif 4' });
      expect(lista[2].razones[0].preguntas).toEqual(['C1']);
    }
    const senal = resp(r('H1', ['senaletica', 'redes']));
    expect(viveEnSenaletica(senal)).toBe(true);
    expect(pares(senal).lista[2]).toMatchObject({ tipo: 'legibilidad', razones: [{ preguntas: ['H1'] }] });
    expect(viveEnSenaletica(resp(r('H1', ['redes', 'senaletica'])))).toBe(false);
  });

  it('sin 55+ ni señalética, el tercero es otra familia cercana', () => {
    const { lista } = pares(resp(r('C1', { rangos: ['r25_34'], texto: '' })));
    expect(lista[2].tipo).toBe('cercana');
    expect(lista[2].familiaId).toBeTruthy();
  });

  it('respeta el par elegido aunque ya no esté entre los tres', () => {
    const { lista } = pares({});
    expect(parActivo(lista)).toBe(lista[0]);
    expect(parActivo(lista, { titulos: lista[1].titulos, texto: lista[1].texto })).toBe(lista[1]);
    const otro = PALETAS.find((f) => !lista.some((p) => p.titulos === f.tipografia.titulos && p.texto === f.tipografia.texto))!;
    const activo = parActivo(lista, otro.tipografia);
    expect(activo).toMatchObject({ id: 'elegida', ...otro.tipografia, familiaId: otro.id });
  });
});

describe('escala y prueba de caracteres', () => {
  it('escala modular 1.25 desde 16 px y 10 pt', () => {
    const e = escalaTipografica(false);
    expect(e.map((p) => p.id)).toEqual(['cuerpo', 'h4', 'h3', 'h2', 'h1', 'display']);
    expect(e[0]).toEqual({ id: 'cuerpo', px: BASE_PX, pt: BASE_PT });
    e.forEach((p, i) => expect(p.px).toBe(Math.round(16 * RAZON_ESCALA ** i)));
    expect(e.map((p) => p.px)).toEqual([16, 20, 25, 31, 39, 49]);
  });

  it('con público de 55+ sube un paso y nunca baja de los mínimos', () => {
    const normal = escalaTipografica(false);
    const mayor = escalaTipografica(true);
    expect(mayor[0].px).toBe(20);
    expect(mayor[0].pt).toBe(12.5);
    mayor.forEach((p, i) => expect(p.px).toBeGreaterThanOrEqual(normal[i].px));
    for (const e of [normal, mayor]) for (const p of e) { expect(p.px).toBeGreaterThanOrEqual(16); expect(p.pt).toBeGreaterThanOrEqual(9); }
  });

  it('la frase de prueba verifica ñ, tildes, diéresis y signos de apertura', () => {
    expect(FRASE_PRUEBA).toBe('¿Qué pasó, señor Núñez? ¡El pingüino ganó en Cali!');
    for (const c of ['ñ', 'Ñ'.toLowerCase(), 'é', 'ó', 'ú', 'ü', '¿', '¡']) expect(FRASE_PRUEBA).toContain(c);
  });
});
