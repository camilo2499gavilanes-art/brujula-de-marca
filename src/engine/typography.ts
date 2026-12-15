// Motor de tipografía (sección "Tipografía" del brief): tres pares por marca, escala modular y tamaños mínimos.
//
// Decisiones aprobadas (plan de la Fase 2):
// - Par 1: el de la familia de la propuesta activa (la elegida o, si no hay, la recomendada).
// - Par 2: el de la familia más cercana al punto de la marca en el mapa, con un par distinto al primero.
// - Par 3: el de máxima legibilidad (Inter + Source Serif 4) si el público tiene 55 años o más (C1) o si la marca
//   vive sobre todo en señalética (H1 en primer lugar); si no, el de la siguiente familia más cercana.
// - Escala modular 1.25 desde 16 px (pantalla) y 10 pt (impreso). Con público de 55+ la base sube un paso (× 1.25).
import { CARACTER_FAMILIA, PAR_LEGIBILIDAD, PALETAS, fuentePorNombre, paletaPorId } from '../data';
import { traducir, type TratoUI } from '../i18n';
import type { IdPasoEscala, ParTipografico, PasoTipografico, PropuestaApp, PuntoMapa, Razon, Respuesta, ValorCliente } from '../types';
import { distanciaMapa } from './palette';
import { valorDe } from './recorrido';

export const FRASE_PRUEBA = '¿Qué pasó, señor Núñez? ¡El pingüino ganó en Cali!';
export const RAZON_ESCALA = 1.25;
export const BASE_PX = 16;
export const BASE_PT = 10;
export const RANGOS_MAYORES = ['r55_64', 'r65'];

const PASOS: IdPasoEscala[] = ['cuerpo', 'h4', 'h3', 'h2', 'h1', 'display'];

export function publicoMayor(respuestas: Record<string, Respuesta>): boolean {
  const c1 = valorDe(respuestas, 'C1') as ValorCliente | undefined;
  return !!c1?.rangos?.some((r) => RANGOS_MAYORES.includes(r));
}

export function viveEnSenaletica(respuestas: Record<string, Respuesta>): boolean {
  const h1 = valorDe(respuestas, 'H1');
  return Array.isArray(h1) && h1[0] === 'senaletica';
}

/** Letras de respaldo del mismo tipo, para que nada se vea roto mientras carga o si falla. */
export function respaldosFuente(nombre: string): string[] {
  return fuentePorNombre.get(nombre)?.categoria === 'serif' ? ['Georgia', 'Times New Roman', 'serif'] : ['system-ui', 'Segoe UI', 'Roboto', 'sans-serif'];
}

const GENERICAS = new Set(['serif', 'sans-serif', 'system-ui']);

/** Familia CSS con sus respaldos: "Lora", "Georgia", "Times New Roman", serif. */
export function pilaFuente(nombre: string): string {
  return [nombre, ...respaldosFuente(nombre)].map((f) => (GENERICAS.has(f) ? f : `"${f}"`)).join(', ');
}

export const pesoTitulo = (nombre: string) => fuentePorNombre.get(nombre)?.pesoTitulo ?? 700;

const redondear = (n: number, decimales: number) => Math.round(n * 10 ** decimales) / 10 ** decimales;

/** Tamaños de cuerpo a display con razón 1.25. Nunca baja de 16 px ni de 10 pt. */
export function escalaTipografica(mayor: boolean): PasoTipografico[] {
  const factor = mayor ? RAZON_ESCALA : 1;
  return PASOS.map((id, i) => ({
    id,
    px: Math.round(BASE_PX * factor * RAZON_ESCALA ** i),
    pt: redondear(BASE_PT * factor * RAZON_ESCALA ** i, 1),
  }));
}

export interface ContextoTipografia {
  propuestas: PropuestaApp[];
  activa: PropuestaApp;
  objetivo: PuntoMapa;
  respuestas: Record<string, Respuesta>;
  trato?: TratoUI;
  /** Peso del croma en la distancia del mapa (calibrable). */
  pesoCroma?: number;
}

const clavePar = (titulos: string, texto: string) => `${titulos}|${texto}`;

export function proponerPares(ctx: ContextoTipografia): ParTipografico[] {
  const t = (k: string, v: Record<string, string | number> = {}) => traducir(k, v, ctx.trato ?? 'tu');
  const preguntasColor = [...new Set(ctx.activa.razones.flatMap((r) => r.preguntas))];
  const usados = new Set<string>();
  const pares: ParTipografico[] = [];

  const familiaActiva = paletaPorId.get(ctx.activa.familiaId)!;
  const estrategia = t(`color.estrategia.nombre.${ctx.activa.estrategia}`);
  pares.push({
    id: 'paleta',
    tipo: 'paleta',
    ...familiaActiva.tipografia,
    familiaId: familiaActiva.id,
    caracter: CARACTER_FAMILIA[familiaActiva.id],
    razones: [{ texto: t('tipografia.razon.paleta', { familia: familiaActiva.nombre, estrategia, caracter: CARACTER_FAMILIA[familiaActiva.id] }), preguntas: preguntasColor }],
  });
  usados.add(clavePar(familiaActiva.tipografia.titulos, familiaActiva.tipografia.texto));

  const cercanas = PALETAS
    .filter((f) => f.id !== familiaActiva.id)
    .map((f) => ({ f, d: distanciaMapa(ctx.objetivo, f.punto, ctx.pesoCroma) }))
    .sort((a, b) => a.d - b.d)
    .map((x) => x.f)
    .filter((f) => {
      const clave = clavePar(f.tipografia.titulos, f.tipografia.texto);
      if (usados.has(clave)) return false;
      usados.add(clave);
      return true;
    });
  const razonCercana = (nombre: string, orden: 'segunda' | 'tercera'): Razon[] => [
    { texto: t(`tipografia.razon.${orden}`, { familia: nombre }), preguntas: ['F1', 'E2'] },
  ];
  const [segunda, tercera] = cercanas;
  pares.push({
    id: 'cercana', tipo: 'cercana', ...segunda.tipografia, familiaId: segunda.id,
    caracter: CARACTER_FAMILIA[segunda.id], razones: razonCercana(segunda.nombre, 'segunda'),
  });

  const mayor = publicoMayor(ctx.respuestas);
  const senaletica = viveEnSenaletica(ctx.respuestas);
  if (mayor || senaletica) {
    const razones: Razon[] = [];
    if (mayor) razones.push({ texto: t('tipografia.razon.mayor'), preguntas: ['C1'] });
    if (senaletica) razones.push({ texto: t('tipografia.razon.senaletica'), preguntas: ['H1'] });
    pares.push({
      id: 'legibilidad', tipo: 'legibilidad', titulos: PAR_LEGIBILIDAD.titulos, texto: PAR_LEGIBILIDAD.texto,
      caracter: PAR_LEGIBILIDAD.caracter, razones,
    });
  } else {
    pares.push({
      id: 'tercera', tipo: 'cercana', ...tercera.tipografia, familiaId: tercera.id,
      caracter: CARACTER_FAMILIA[tercera.id], razones: razonCercana(tercera.nombre, 'tercera'),
    });
  }
  return pares;
}

/**
 * El par que manda en el kit: el que eligió la persona o, si no eligió, el primero.
 * Si la elección ya no está entre los tres (cambiaron las respuestas), se respeta igual, como un color bloqueado.
 */
export function parActivo(pares: ParTipografico[], elegida?: { titulos: string; texto: string }, trato: TratoUI = 'tu'): ParTipografico {
  if (!elegida) return pares[0];
  const igual = pares.find((p) => p.titulos === elegida.titulos && p.texto === elegida.texto);
  if (igual) return igual;
  const familia = PALETAS.find((f) => f.tipografia.titulos === elegida.titulos && f.tipografia.texto === elegida.texto);
  return {
    id: 'elegida', tipo: familia ? 'cercana' : 'legibilidad', ...elegida, familiaId: familia?.id,
    caracter: familia ? CARACTER_FAMILIA[familia.id] : PAR_LEGIBILIDAD.caracter,
    razones: [{ texto: traducir('tipografia.razon.elegidaAntes', {}, trato), preguntas: [] }],
  };
}
