// Proyectos con respuestas al azar (semilla fija) para comparar análisis completos antes y después de un cambio.
import { createHash } from 'node:crypto';
import { ARQUETIPOS_DEF, EMOCIONES, NICHOS, preguntaPorId } from '../../src/data';
import { VERSION_ESQUEMA, type ProyectoGuardado, type Respuesta } from '../../src/types';

export function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

const FECHA = '2026-12-15T10:00:00.000Z';
const NOMBRES = ['Sazón de la 5', 'Lumen', 'Panadería y Pastelería La Abuela Rosa', 'Huellitas', 'Café Origen', ''];
const ESTRELLAS = ['B1', 'B3', 'B4', 'B5', 'C1', 'C3', 'D1', 'D3', 'D4', 'D6', 'E2', 'E3', 'E4', 'F1', 'F2', 'F4', 'G1'];

/** 15 sectores × `porNicho` proyectos, alternando Exprés y Completo, tú y usted, con y sin datos de color. */
export function proyectosAlAzar(semilla = 2026, porNicho = 8): ProyectoGuardado[] {
  const rnd = azar(semilla);
  const elegir = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
  const algunos = <T,>(l: readonly T[], max: number) => l.filter(() => rnd() < max / l.length).slice(0, max);
  const hex = () => '#' + Math.floor(rnd() * 0xffffff).toString(16).padStart(6, '0').toUpperCase();
  const ops = (id: string) => (preguntaPorId.get(id)?.opciones ?? []).map((o) => o.id);
  const desl = (id: string) => Object.fromEntries((preguntaPorId.get(id)?.deslizadores ?? []).map((d) => [d.id, 1 + Math.floor(rnd() * 7)]));
  const lista: ProyectoGuardado[] = [];
  let n = 0;
  for (const nicho of NICHOS) {
    for (let i = 0; i < porNicho; i++, n++) {
      const nombre = elegir(NOMBRES);
      const e3 = algunos(ops('E3'), 6);
      const arq = ARQUETIPOS_DEF.map((a) => a.id);
      const valores: Record<string, unknown> = {
        A1: { texto: nombre, sinNombre: !nombre },
        A2: { nicho: nicho.id, frase: '' },
        A3: elegir(ops('A3')),
        B1: 'Existimos para que cada cliente se sienta en casa.',
        B3: 'Resolver el día a día sin complicaciones.',
        B4: 'El trato de siempre.',
        B5: Object.fromEntries(algunos(ops('B5'), 3).map((v) => [v, ''])),
        C1: { rangos: algunos(ops('C1'), 2), texto: 'Vecinos del barrio.' },
        C3: 'Algo rico y rápido.',
        D1: { competidores: [{ nombre: 'Competencia Central', bien: 'precio', mal: 'demora' }] },
        D3: desl('D3'),
        D4: { categoria: 'servicio', diferencia: 'atención personal', pruebas: { 'Competencia Central': rnd() < 0.5 } },
        D6: elegir(ops('D6')),
        E2: desl('E2'),
        E3: { si: e3.slice(0, 3), no: e3.slice(3) },
        E4: { principal: elegir(arq), secundario: elegir(arq) },
        F1: algunos(EMOCIONES.map((e) => e.id), 3),
        F2: algunos(ops('F2'), 2),
        F4: { encanta: rnd() < 0.5 ? [hex()] : [], obligatorio: rnd() < 0.3 ? hex() : undefined, vetados: rnd() < 0.5 ? [hex()] : [] },
        G1: elegir(ops('G1')),
        C2: algunos(ops('C2'), 3),
        D2: rnd() < 0.5 ? { colores: [hex(), hex()] } : undefined,
        F3: Object.fromEntries((preguntaPorId.get('F3')?.deslizadores ?? []).map((d) => [d.id, rnd() < 0.5 ? 'izquierda' : 'derecha'])),
        F5: { chips: algunos(ops('F5'), 2), texto: '' },
        G2: desl('G2'),
        H1: algunos(ops('H1'), 3),
        H2: algunos(ops('H2'), 2),
      };
      const duracion = n % 2 === 0 ? 'expres' : 'completo';
      const respuestas: Record<string, Respuesta> = {};
      for (const [id, valor] of Object.entries(valores)) {
        if (valor === undefined) continue;
        if (duracion === 'expres' && !ESTRELLAS.includes(id) && !['A1', 'A2', 'A3'].includes(id)) continue;
        if (rnd() < 0.05) { respuestas[id] = { preguntaId: id, valor: null, noSeAun: true, actualizada: FECHA }; continue; }
        respuestas[id] = { preguntaId: id, valor, actualizada: FECHA };
      }
      lista.push({
        id: `azar-${nicho.id}-${i}`, versionEsquema: VERSION_ESQUEMA, nombre, nicho: nicho.id, modo: 'guiado', duracion,
        tratoInterfaz: n % 3 === 0 ? 'usted' : 'tu', respuestas, propuestas: [], contradiccionesMantenidas: [], creado: FECHA, actualizado: FECHA,
      });
    }
  }
  return lista;
}

/** JSON canónico con los números redondeados a 9 decimales (absorbe diferencias de 1e-17 en el orden de las sumas). */
export function canonico(valor: unknown): string {
  return JSON.stringify(valor, (_k, v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : String(v);
    if (typeof v === 'function') return undefined;
    if (v instanceof Map) return Object.fromEntries(v);
    return v;
  });
}

export const huella = (valor: unknown) => createHash('sha256').update(canonico(valor)).digest('hex').slice(0, 16);

/** Huella de un análisis completo, sin el contexto interno del kit (son las mismas entradas, ya cubiertas en el resto). */
export function huellaAnalisis(a: { kit: { contexto: unknown } }): string {
  const { contexto: _contexto, ...kit } = a.kit;
  return huella({ ...a, kit });
}
