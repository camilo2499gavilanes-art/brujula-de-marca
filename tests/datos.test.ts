// Los JSON de src/data cumplen los tipos y reproducen exactamente los datos del BRIEF.md.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wcagContrast } from 'culori';
import { ARQUETIPOS_DEF, DIMENSIONES_DEF, EMOCIONES, NICHOS, PALETAS, PREGUNTAS, MARCOS } from '../src/data';
import { ARQUETIPOS, DIMENSIONES } from '../src/engine/personality';
import type { Efectos, Opcion } from '../src/types';

const brief = readFileSync(new URL('../BRIEF.md', import.meta.url), 'utf8');
function csv(header: string) {
  const i = brief.indexOf('```csv\n' + header);
  const filas = brief.slice(i + 7, brief.indexOf('```', i + 7)).trim().split('\n');
  const cols = filas[0].split(',');
  return filas.slice(1).map((l) => Object.fromEntries(l.split(',').map((v, k) => [cols[k], v])));
}
const NICHO_IDS = NICHOS.map((n) => n.id);
const FAMILIA_IDS = PALETAS.map((f) => f.id);

function opcionesDe(p: (typeof PREGUNTAS)[number]): Opcion[] {
  return [...(p.opciones ?? []), ...(p.casillas ?? []), ...(p.deslizadores ?? []).flatMap((d) => [d.izquierda, d.derecha])];
}
function revisarEfectos(e: Efectos | undefined, donde: string) {
  if (!e) return;
  for (const k of Object.keys(e.personalidad ?? {})) expect(DIMENSIONES, `${donde}: dimensión ${k}`).toContain(k);
  for (const k of Object.keys(e.arquetipos ?? {})) expect(ARQUETIPOS, `${donde}: arquetipo ${k}`).toContain(k);
  for (const k of Object.keys(e.bonusFamilias ?? {})) expect(FAMILIA_IDS, `${donde}: familia ${k}`).toContain(k);
  for (const k of Object.keys(e.mapa ?? {})) expect(['x', 'y', 'croma']).toContain(k);
}

describe('banco de preguntas', () => {
  it('tiene 41 preguntas, 20 de Exprés, ids únicos y en orden A1…I1', () => {
    expect(PREGUNTAS).toHaveLength(41);
    expect(PREGUNTAS.filter((p) => p.expres)).toHaveLength(20);
    expect(new Set(PREGUNTAS.map((p) => p.id)).size).toBe(41);
    expect(PREGUNTAS[0].id).toBe('A1');
    expect(PREGUNTAS.at(-1)?.id).toBe('I1');
  });

  it('las ★ del brief son exactamente las de Exprés', () => {
    const estrellas = [...brief.matchAll(/^\| ([A-I]\d) ★ \|/gm)].map((m) => m[1]).sort();
    expect(estrellas).toHaveLength(20);
    expect(PREGUNTAS.filter((p) => p.expres).map((p) => p.id).sort()).toEqual(estrellas);
  });

  it('cada pregunta trae texto en tú y usted, ayuda, título y lo que alimenta', () => {
    for (const p of PREGUNTAS) {
      expect(p.texto.tu.length, p.id).toBeGreaterThan(5);
      expect(p.texto.usted.length, p.id).toBeGreaterThan(5);
      expect(p.texto.usted, `${p.id} usted ≠ tú salvo que no tenga verbo conjugado`).toBeDefined();
      expect(p.ayuda.length, p.id).toBeGreaterThan(20);
      expect(p.titulo.length, p.id).toBeGreaterThan(2);
      expect(p.alimenta.length, p.id).toBeGreaterThan(0);
      expect(p.bloque, p.id).toBe(p.id[0]);
    }
  });

  it('los efectos apuntan a dimensiones, arquetipos y familias que existen', () => {
    for (const p of PREGUNTAS) for (const o of opcionesDe(p)) revisarEfectos(o.efectos, `${p.id}.${o.id}`);
  });

  it('cumple los conteos del brief: valores, adjetivos, escalas, frases, emociones y pares', () => {
    const q = (id: string) => PREGUNTAS.find((p) => p.id === id)!;
    expect(q('B5').opciones).toHaveLength(17);
    expect(q('E3').opciones).toHaveLength(40);
    expect(q('E2').deslizadores).toHaveLength(8);
    expect(q('G2').deslizadores).toHaveLength(4);
    expect(q('F3').deslizadores).toHaveLength(8);
    expect(q('E4').opciones?.map((o) => o.id).sort()).toEqual([...ARQUETIPOS].sort());
    expect(q('F1').opciones?.map((o) => o.id).sort()).toEqual(EMOCIONES.map((e) => e.id).sort());
    expect(q('C2').opciones).toHaveLength(12);
    expect(q('F2').opciones).toHaveLength(9);
    expect(q('H1').opciones).toHaveLength(10);
  });

  it('los efectos de E2 y D6 coinciden con la tabla "Efectos iniciales" del brief', () => {
    const e2 = PREGUNTAS.find((p) => p.id === 'E2')!;
    const polo = (id: string) => e2.deslizadores!.flatMap((d) => [d.izquierda, d.derecha]).find((o) => o.id === id)!;
    expect(polo('divertida').efectos).toMatchObject({ personalidad: { emocion: 2, sinceridad: 1 }, arquetipos: { bufon: 1, persona_comun: 1 }, mapa: { x: -0.15, y: -0.15, croma: 0.2 } });
    expect(polo('robusta').efectos).toMatchObject({ personalidad: { rudeza: 2 }, mapa: { y: 0.35 } });
    expect(polo('local').efectos).toMatchObject({ personalidad: { sinceridad: 1, pasion: 1 } });
    const d6 = PREGUNTAS.find((p) => p.id === 'D6')!;
    expect(d6.opciones!.find((o) => o.id === 'exclusivo')!.efectos).toMatchObject({ personalidad: { sofisticacion: 3 }, mapa: { y: 0.3, croma: -0.2 } });
  });

  it('los textos legales de Colombia por nicho traen su versión en usted', () => {
    for (const n of NICHOS.filter((x) => x.colombia)) {
      expect(n.colombiaUsted, n.id).toBeTruthy();
      expect(n.colombiaUsted, n.id).not.toMatch(/\b(reserva|verifica|vendes|tienes|puedes)\b/);
    }
  });

  it('los ejemplos por nicho cubren los 15 nichos', () => {
    for (const p of PREGUNTAS) {
      if (!p.ejemplosPorNicho) continue;
      expect(Object.keys(p.ejemplosPorNicho).sort(), p.id).toEqual([...NICHO_IDS].sort());
    }
    expect(PREGUNTAS.filter((p) => p.ejemplosPorNicho).length).toBeGreaterThanOrEqual(14);
  });

  it('los supuestos del Exprés solo existen en preguntas fuera de Exprés y usan opciones válidas', () => {
    for (const p of PREGUNTAS) {
      if (!p.porDefectoPorNicho) continue;
      expect(p.expres, p.id).toBe(false);
      for (const [nicho, valor] of Object.entries(p.porDefectoPorNicho)) {
        expect(['_general', ...NICHO_IDS], `${p.id}: ${nicho}`).toContain(nicho);
        const ids = new Set(opcionesDe(p).map((o) => o.id));
        const deslizadores = new Set((p.deslizadores ?? []).map((d) => d.id));
        if (Array.isArray(valor)) for (const v of valor) expect(ids, `${p.id}.${nicho}`).toContain(v);
        else if (typeof valor === 'string') expect(ids).toContain(valor);
        else for (const k of Object.keys(valor as object)) expect(deslizadores, `${p.id}.${nicho}`).toContain(k);
      }
    }
  });
});

describe('familias de paleta', () => {
  const filas = csv('id,nombre');
  it('las 14 familias reproducen exactamente los HEX y coordenadas del brief', () => {
    expect(PALETAS).toHaveLength(14);
    for (const f of filas) {
      const j = PALETAS.find((x) => x.id === f.id)!;
      expect(j.nombre).toBe(f.nombre);
      expect(j.colores).toEqual({ principal: f.principal, secundario: f.secundario, acento: f.acento, neutro_oscuro: f.neutro_oscuro, neutro_claro: f.neutro_claro });
      expect(j.punto).toEqual({ x: Number(f.x), y: Number(f.y), croma: Number(f.croma) });
      expect(j.tipografia).toEqual({ titulos: f.titulos, texto: f.texto });
      expect(j.textoSobrePrincipal).toBe(f.texto_sobre_principal);
    }
  });
  it('cumplen el contraste que promete el brief', () => {
    for (const f of PALETAS) {
      expect(wcagContrast(f.colores.neutro_oscuro, f.colores.neutro_claro), f.id).toBeGreaterThan(10);
      expect(wcagContrast(f.colores[f.textoSobrePrincipal], f.colores.principal), f.id).toBeGreaterThan(4.7);
    }
  });
  it('las familias afines de cada nicho coinciden con la columna "nichos"', () => {
    for (const n of NICHOS) {
      const desdeCsv = PALETAS.filter((f) => f.nichos.includes(n.id)).map((f) => f.id).sort();
      expect([...n.familiasAfines].sort(), n.id).toEqual(desdeCsv);
    }
  });
});

describe('emociones, arquetipos, dimensiones y marcos', () => {
  it('emociones y arquetipos tienen las coordenadas del brief', () => {
    for (const f of csv('emocion,x')) expect(EMOCIONES.find((e) => e.id === f.emocion)?.punto).toEqual({ x: Number(f.x), y: Number(f.y), croma: Number(f.croma) });
    for (const f of csv('arquetipo,x')) expect(ARQUETIPOS_DEF.find((a) => a.id === f.arquetipo)?.punto).toEqual({ x: Number(f.x), y: Number(f.y), croma: Number(f.croma) });
    expect(EMOCIONES).toHaveLength(16);
    expect(ARQUETIPOS_DEF).toHaveLength(12);
  });
  it('cada motivación agrupa tres arquetipos', () => {
    const conteo: Record<string, number> = {};
    for (const a of ARQUETIPOS_DEF) conteo[a.motivacion] = (conteo[a.motivacion] ?? 0) + 1;
    expect(conteo).toEqual({ independencia: 3, riesgo_maestria: 3, pertenencia: 3, estabilidad: 3 });
  });
  it('hay seis dimensiones y "pasión" es opcional', () => {
    expect(DIMENSIONES_DEF.map((d) => d.id)).toEqual(DIMENSIONES);
    expect(DIMENSIONES_DEF.find((d) => d.id === 'pasion')?.opcional).toBe(true);
  });
  it('los 15 nichos y los marcos de conocimiento están completos', () => {
    expect(NICHOS).toHaveLength(15);
    for (const n of NICHOS) for (const k of ['valora', 'codigos', 'comoDestacar', 'puntosContacto', 'errores', 'indicadores'] as const) expect(n[k], `${n.id}.${k}`).toBeTruthy();
    expect(MARCOS.marcos.length).toBeGreaterThanOrEqual(11);
    expect(MARCOS.principios).toHaveLength(3);
  });
});
