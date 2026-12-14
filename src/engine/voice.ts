// Motor de voz (sección "Voz, tono y mensajes" del brief): perfil de voz, plataforma verbal, eslóganes y textos de ejemplo.
//
// Todo sale de plantillas de src/data/voice.json. En las plantillas:
// - {quieres} se conjuga según el trato de la marca (tú, usted o vos) con src/data/conjugaciones.json.
// - {{marca}} es un dato de la marca. Si un segmento usa un dato vacío, se omite el segmento entero.
// Valores iniciales calibrables (plan de la Fase 2):
// - Ejes de NN/g (1 a 7, más alto = más de esa cualidad): humor = G2 seria_humor; formalidad = 8 − formal_casual;
//   respeto = 8 − respetuosa_irreverente; entusiasmo = sobria_entusiasta. Sin respuesta, 4.
// - Registro de las plantillas: formal si formalidad ≥ 5, casual si ≤ 3, neutro en el medio.
// - Rasgos: las tres primeras palabras «sí» de E3; si faltan, las de la dimensión de personalidad más alta,
//   sin repetir ni usar palabras «nunca».
// - «Así sí / Así no»: los tres ejes más alejados del centro (4).
// - Eslóganes: arquetipo, valor (B5), emoción (F1) y rasgos, de cinco palabras o menos, sin repetir.
import conjugaciones from '../data/conjugaciones.json';
import voz from '../data/voice.json';
import { ARQUETIPOS_DEF, DIMENSIONES_DEF, EMOCIONES, preguntaPorId } from '../data';
import { traducir, type TratoUI } from '../i18n';
import type {
  Arquetipo, ClaveTexto, Dimension, EjemploVoz, PerfilVoz, RasgoVoz, Razon, RegistroVoz, Respuesta, TextoMarca, Trato,
  ValorCliente, ValorCompetidores, ValorSiNo, ValorUnicidad, ValorValores, VozApp,
} from '../types';
import { listaHumana } from './explain';
import type { ResultadoPersonalidad } from './personality';
import { valorDe } from './recorrido';

export const TRATOS: Trato[] = ['tu', 'usted', 'vos'];
export const MAX_BIO = 150;
export const MAX_PALABRAS_ESLOGAN = 5;
export const PALABRAS_POR_SEGUNDO = 2.5;

const FORMAS = conjugaciones.formas as Record<string, string[]>;
type Eje = keyof PerfilVoz['ejes'];
const EJES: Eje[] = ['humor', 'formalidad', 'respeto', 'entusiasmo'];

// ───────── Conjugación ─────────

const TOKEN = /(?<!\{)\{([^{}]+)\}(?!\})/g;
const DATO = /\{\{(\w+)\}\}/g;

const mayuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Conjuga cada {forma} de la plantilla según el trato. Si el token empieza en mayúscula, el resultado también. */
export function conjugar(plantilla: string, trato: Trato): string {
  const i = TRATOS.indexOf(trato);
  return plantilla.replace(TOKEN, (original, token: string) => {
    const formas = FORMAS[token[0].toLowerCase() + token.slice(1)];
    if (!formas) return original;
    return token[0] !== token[0].toLowerCase() ? mayuscula(formas[i]) : formas[i];
  });
}

/** Datos que usan las plantillas, ya en forma de frase. Vacío = falta. */
export type DatosMarca = Record<string, string>;

/** Arma un texto con los segmentos que tienen todos sus datos. Devuelve también los datos que faltaron. */
export function rellenar(segmentos: string[], datos: DatosMarca, trato: Trato, separador = ' ', completar = false): { texto: string; faltan: string[] } {
  const faltan = new Set<string>();
  const partes: string[] = [];
  for (const seg of segmentos) {
    const usados = [...seg.matchAll(DATO)].map((m) => m[1]);
    const vacios = usados.filter((d) => !datos[d]);
    vacios.forEach((d) => faltan.add(d));
    if (vacios.length && !completar) continue;
    partes.push(conjugar(seg, trato).replace(DATO, (_m, d: string) => datos[d] || `[${ETIQUETA_FALTANTE[d] ?? d}]`));
  }
  return { texto: partes.join(separador), faltan: [...faltan] };
}

const ETIQUETA_FALTANTE: Record<string, string> = {
  publico: 'público', necesidad: 'necesidad', marca: 'marca', categoria: 'categoría', beneficio: 'beneficio',
  alternativa: 'alternativa', diferencia: 'diferencia',
};

/** De qué pregunta sale cada dato. */
export const PREGUNTA_DE_DATO: Record<string, string> = {
  marca: 'A1', proposito: 'B1', necesidad: 'B3', extranarian: 'B4', publico: 'C1', beneficio: 'C3',
  alternativa: 'D1', categoria: 'D4', diferencia: 'D4', pruebas: 'D5',
};

// ───────── Datos de la marca ─────────

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Texto libre listo para ir dentro de una frase: sin punto final y con minúscula inicial (salvo siglas). */
export function enFrase(t: string): string {
  const limpio = t.trim().replace(/[.\s]+$/u, '');
  if (limpio.length > 1 && limpio[1] === limpio[1].toLowerCase()) return limpio[0].toLowerCase() + limpio.slice(1);
  return limpio;
}

const RANGOS: Record<string, [number, number]> = {
  menores_18: [0, 17], r18_24: [18, 24], r25_34: [25, 34], r35_44: [35, 44], r45_54: [45, 54], r55_64: [55, 64], r65: [65, Infinity],
};

export function publicoDesdeRangos(rangos: string[]): string {
  const sel = rangos.map((r) => RANGOS[r]).filter(Boolean);
  if (!sel.length) return '';
  const min = Math.min(...sel.map((r) => r[0]));
  const max = Math.max(...sel.map((r) => r[1]));
  if (min === 0 && max === 17) return 'menores de 18 años';
  if (max === Infinity) return min === 0 ? 'personas de todas las edades' : `personas de ${min} años o más`;
  if (min === 0) return `personas de hasta ${max} años`;
  return `personas de ${min} a ${max} años`;
}

export function datosDeMarca(respuestas: Record<string, Respuesta>, nombre: string, nicho: string): DatosMarca {
  const nichoVoz = (voz.nichos as Record<string, { unidad: string; categoria: string }>)[nicho] ?? voz.nichos._general;
  const c1 = (valorDe(respuestas, 'C1') ?? {}) as Partial<ValorCliente>;
  const d1 = (valorDe(respuestas, 'D1') ?? {}) as Partial<ValorCompetidores>;
  const d4 = (valorDe(respuestas, 'D4') ?? {}) as Partial<ValorUnicidad>;
  const d5 = valorDe(respuestas, 'D5');
  const competidores = (d1.competidores ?? []).map((c) => c.nombre?.trim()).filter(Boolean) as string[];
  const pruebas = Array.isArray(d5) ? d5.map(texto).filter(Boolean) : [];
  return {
    marca: nombre.trim(),
    proposito: enFrase(texto(valorDe(respuestas, 'B1')).replace(/^existimos\s+para\s+/i, '')),
    necesidad: enFrase(texto(valorDe(respuestas, 'B3'))),
    extranarian: enFrase(texto(valorDe(respuestas, 'B4'))),
    publico: enFrase(texto(c1.texto)) || publicoDesdeRangos(c1.rangos ?? []),
    beneficio: enFrase(texto(valorDe(respuestas, 'C3'))),
    alternativa: listaHumana(competidores),
    categoria: enFrase(texto(d4.categoria)) || nichoVoz.categoria,
    diferencia: enFrase(texto(d4.diferencia)),
    pruebas: listaHumana(pruebas.map(enFrase)),
    unidad: nichoVoz.unidad,
  };
}

// ───────── Perfil ─────────

export function tratoDeMarca(respuestas: Record<string, Respuesta>, tratoUI: TratoUI): Trato {
  const g1 = valorDe(respuestas, 'G1');
  return TRATOS.includes(g1 as Trato) ? (g1 as Trato) : tratoUI;
}

export function ejesDeVoz(respuestas: Record<string, Respuesta>): PerfilVoz['ejes'] {
  const g2 = (valorDe(respuestas, 'G2') ?? {}) as Record<string, number>;
  const v = (k: string) => (typeof g2[k] === 'number' ? g2[k] : 4);
  return { humor: v('seria_humor'), formalidad: 8 - v('formal_casual'), respeto: 8 - v('respetuosa_irreverente'), entusiasmo: v('sobria_entusiasta') };
}

export function registroDe(ejes: PerfilVoz['ejes']): RegistroVoz {
  if (ejes.formalidad >= 5) return 'formal';
  if (ejes.formalidad <= 3) return 'casual';
  return 'neutro';
}

const nivel = (v: number): 'alto' | 'medio' | 'bajo' => (v >= 5 ? 'alto' : v <= 3 ? 'bajo' : 'medio');

const RASGOS = voz.rasgos as Record<string, { plural: string; limite: string }>;
const etiquetaE3 = (id: string) => preguntaPorId.get('E3')?.opciones?.find((o) => o.id === id)?.etiqueta ?? id;

export function rasgosDeVoz(respuestas: Record<string, Respuesta>, personalidad: ResultadoPersonalidad, t: (k: string, v?: Record<string, string>) => string): { rasgos: RasgoVoz[]; ids: string[] } {
  const e3 = (valorDe(respuestas, 'E3') ?? { si: [], no: [] }) as ValorSiNo;
  const no = new Set(e3.no ?? []);
  const elegidos: { id: string; razon: Razon }[] = [];
  for (const id of e3.si ?? []) {
    if (elegidos.length === 3) break;
    if (RASGOS[id]) elegidos.push({ id, razon: { texto: t('voz.razon.rasgoE3', { palabra: etiquetaE3(id) }), preguntas: ['E3'] } });
  }
  const dimensiones = (Object.entries(personalidad.dimensiones) as [Dimension, number][]).sort((a, b) => b[1] - a[1]);
  for (const [d] of dimensiones) {
    for (const id of (voz.rasgosPorDimension as Record<string, string[]>)[d] ?? []) {
      if (elegidos.length === 3) break;
      if (no.has(id) || elegidos.some((e) => e.id === id)) continue;
      const nombre = DIMENSIONES_DEF.find((x) => x.id === d)?.nombre ?? d;
      const preguntas = [...new Set(personalidad.aportesDimension[d].map((a) => a.preguntaId))];
      elegidos.push({ id, razon: { texto: t('voz.razon.rasgoDimension', { dimension: nombre.toLowerCase() }), preguntas: preguntas.length ? preguntas : ['E2'] } });
    }
  }
  return {
    ids: elegidos.map((e) => e.id),
    rasgos: elegidos.map((e) => ({ id: e.id, texto: `${RASGOS[e.id].plural}, pero no ${RASGOS[e.id].limite}`, razones: [e.razon] })),
  };
}

export function ejemplosDeVoz(ejes: PerfilVoz['ejes'], trato: Trato, t: (k: string, v?: Record<string, string>) => string): EjemploVoz[] {
  const orden = [...EJES].sort((a, b) => Math.abs(ejes[b] - 4) - Math.abs(ejes[a] - 4));
  return orden.slice(0, 3).map((eje) => {
    const datos = (voz.ejemplos as Record<string, { situacion: string } & Record<'alto' | 'medio' | 'bajo', { si: string; no: string }>>)[eje];
    const n = nivel(ejes[eje]);
    return {
      eje, situacion: datos.situacion, si: conjugar(datos[n].si, trato), no: conjugar(datos[n].no, trato),
      razones: [{
        texto: n === 'medio'
          ? t('voz.razon.ejemploMedio', { izquierda: t(`voz.eje.${eje}.izquierda`), derecha: t(`voz.eje.${eje}.derecha`) })
          : t('voz.razon.ejemploPolo', { polo: t(`voz.eje.${eje}.${n === 'alto' ? 'derecha' : 'izquierda'}`) }),
        preguntas: ['G2'],
      }],
    };
  });
}

// ───────── Textos ─────────

const palabras = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

interface Candidato { texto: string; razon: Razon }

function candidatosEslogan(ctx: ContextoVoz, datos: DatosMarca, rasgos: string[], trato: Trato, t: (k: string, v?: Record<string, string>) => string): Candidato[] {
  const { personalidad, respuestas } = ctx;
  const porArquetipo = (a: Arquetipo | null, i: number): Candidato | null => {
    if (!a) return null;
    const plantilla = (voz.esloganes.arquetipos as Record<string, string[]>)[a]?.[i];
    if (!plantilla) return null;
    const nombre = ARQUETIPOS_DEF.find((x) => x.id === a)?.nombre ?? a;
    const preguntas = [...new Set(personalidad.aportesArquetipo[a].map((x) => x.preguntaId))];
    return { texto: conjugar(plantilla, trato), razon: { texto: t('voz.razon.esloganArquetipo', { arquetipo: nombre.toLowerCase() }), preguntas: preguntas.length ? preguntas : ['E4'] } };
  };
  const b5 = Object.keys((valorDe(respuestas, 'B5') ?? {}) as ValorValores);
  const porValor = (i: number): Candidato | null => {
    const id = b5[i];
    const etiqueta = preguntaPorId.get('B5')?.opciones?.find((o) => o.id === id)?.etiqueta;
    if (!etiqueta) return null;
    return { texto: rellenar([voz.esloganes.valor], { ...datos, valor: etiqueta }, trato).texto, razon: { texto: t('voz.razon.esloganValor', { valor: etiqueta.toLowerCase() }), preguntas: ['B5'] } };
  };
  const f1 = valorDe(respuestas, 'F1');
  const emociones = Array.isArray(f1) ? (f1 as string[]) : [];
  const porEmocion = (i: number): Candidato | null => {
    const id = emociones[i];
    const plantilla = (voz.esloganes.emociones as Record<string, string>)[id];
    if (!plantilla) return null;
    const etiqueta = EMOCIONES.find((e) => e.id === id)?.etiqueta ?? id;
    return { texto: conjugar(plantilla, trato), razon: { texto: t('voz.razon.esloganEmocion', { emocion: etiqueta.toLowerCase() }), preguntas: ['F1'] } };
  };
  const porRasgo = (i: number): Candidato | null => {
    const id = rasgos[i];
    if (!id) return null;
    return {
      texto: rellenar([voz.esloganes.rasgo[i % 2]], { rasgo: RASGOS[id].plural }, trato).texto,
      razon: { texto: t('voz.razon.esloganRasgo', { rasgo: RASGOS[id].plural.toLowerCase() }), preguntas: ['E3'] },
    };
  };
  const respaldo = voz.esloganes.respaldo.map((s) => ({ texto: conjugar(s, trato), razon: { texto: t('voz.razon.esloganRespaldo'), preguntas: ['E4', 'F1', 'B5'] } }));
  return [
    porArquetipo(personalidad.principal, 0), porValor(0), porEmocion(0), porRasgo(0), porArquetipo(personalidad.secundario, 0),
    porArquetipo(personalidad.principal, 1), porEmocion(1), porRasgo(1), porValor(1), porArquetipo(personalidad.secundario, 1),
    ...respaldo,
  ].filter((c): c is Candidato => !!c);
}

export function elegirEsloganes(candidatos: Candidato[]): Candidato[] {
  const vistos = new Set<string>();
  const res: Candidato[] = [];
  for (const c of candidatos) {
    const clave = c.texto.toLowerCase();
    if (res.length === 5 || vistos.has(clave) || palabras(c.texto) > MAX_PALABRAS_ESLOGAN) continue;
    vistos.add(clave);
    res.push(c);
  }
  return res;
}

/** Recorta la bio a 150 caracteres: primero quita la línea del medio y, si aún no cabe, corta en una palabra. */
export function ajustarBio(lineas: string[]): string {
  let partes = [...lineas];
  while (partes.join('\n').length > MAX_BIO && partes.length > 2) partes = [partes[0], ...partes.slice(2)];
  const bio = partes.join('\n');
  if (bio.length <= MAX_BIO) return bio;
  const corte = bio.slice(0, MAX_BIO - 1);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(' '), 1)).replace(/[\s,;:]+$/u, '')}…`;
}

export const segundosDePitch = (s: string) => Math.round(palabras(s) / PALABRAS_POR_SEGUNDO);

export interface ContextoVoz {
  respuestas: Record<string, Respuesta>;
  nombre: string;
  nicho: string;
  personalidad: ResultadoPersonalidad;
  tratoUI: TratoUI;
  editados?: Partial<Record<ClaveTexto, string>>;
  esloganElegido?: number;
}

export function generarVoz(ctx: ContextoVoz): VozApp {
  const t = (k: string, v: Record<string, string> = {}) => traducir(k, v, ctx.tratoUI);
  const trato = tratoDeMarca(ctx.respuestas, ctx.tratoUI);
  const ejes = ejesDeVoz(ctx.respuestas);
  const registro = registroDe(ejes);
  const datos = datosDeMarca(ctx.respuestas, ctx.nombre, ctx.nicho);
  const { rasgos, ids } = rasgosDeVoz(ctx.respuestas, ctx.personalidad, t);

  const e3 = (valorDe(ctx.respuestas, 'E3') ?? { si: [], no: [] }) as ValorSiNo;
  const g4 = (valorDe(ctx.respuestas, 'G4') ?? { si: [], no: [] }) as ValorSiNo;
  const unicos = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
  const perfil: PerfilVoz = {
    trato, ejes, rasgos: rasgos.map((r) => r.texto),
    palabrasSi: unicos([...(e3.si ?? []).map(etiquetaE3), ...(g4.si ?? [])]),
    palabrasNo: unicos([...(e3.no ?? []).map(etiquetaE3), ...(g4.no ?? [])]),
  };

  const temas = (preguntas: string[]) => listaHumana(preguntas.map((p) => preguntaPorId.get(p)?.titulo.toLowerCase() ?? p));
  const razonRegistro: Razon = { texto: t('voz.razon.registro', { registro: t(`voz.registro.${registro}`) }), preguntas: ['G2'] };
  const crear = (clave: ClaveTexto, sugerido: string, faltan: string[], razones: Razon[]): TextoMarca => {
    const editado = ctx.editados?.[clave];
    return {
      clave, sugerido, texto: editado ?? sugerido, editado: editado !== undefined, razones,
      faltan: [...new Set(faltan.map((d) => PREGUNTA_DE_DATO[d]).filter(Boolean))],
    };
  };
  interface Opciones { d?: DatosMarca; separador?: string; completar?: boolean; ajustar?: (s: string) => string; porRegistro?: boolean }
  const armar = (clave: ClaveTexto, segmentos: string[], o: Opciones = {}) => {
    const d = o.d ?? datos;
    const r = rellenar(segmentos, d, trato, o.separador ?? ' ', o.completar ?? false);
    const final = o.ajustar ? o.ajustar(r.texto) : r.texto;
    // Las razones citan solo las respuestas que quedaron en el texto final (la bio puede perder una línea).
    const usados = [...new Set(segmentos.flatMap((s) => [...s.matchAll(DATO)].map((m) => m[1])))].filter((x) => d[x] && final.includes(d[x]));
    const preguntas = [...new Set(usados.map((x) => PREGUNTA_DE_DATO[x]).filter(Boolean))]
      .filter((p) => !r.faltan.some((x) => PREGUNTA_DE_DATO[x] === p));
    const razones: Razon[] = preguntas.length ? [{ texto: t('voz.razon.texto', { temas: temas(preguntas) }), preguntas }] : [];
    if (o.porRegistro) razones.push(razonRegistro);
    return crear(clave, final, r.faltan, razones);
  };

  const plataforma = [
    armar('proposito', voz.plataforma.proposito),
    armar('mision', voz.plataforma.mision),
    armar('promesa', voz.plataforma.promesa),
    armar('posicionamiento', voz.plataforma.posicionamiento, { completar: true }),
    armar('unicidad', voz.plataforma.unicidad),
    armar('pitch', voz.plataforma.pitch[registro], { porRegistro: true }),
  ];

  const esloganes = elegirEsloganes(candidatosEslogan(ctx, datos, ids, trato, t))
    .map((c, i) => crear(`eslogan${i}` as ClaveTexto, c.texto, [], [c.razon]));
  const elegido = esloganes[Math.min(Math.max(ctx.esloganElegido ?? 0, 0), esloganes.length - 1)];
  const d = { ...datos, eslogan: elegido?.texto ?? '' };

  const m = voz.muestras;
  const muestras = [
    armar('bio', m.bio[registro], { d, separador: m.bio.separador, porRegistro: true, ajustar: (s) => ajustarBio(s.split('\n')) }),
    armar('whatsapp', m.whatsapp[registro], { d, separador: m.whatsapp.separador, porRegistro: true }),
    armar('queja', m.queja[registro], { d, separador: m.queja.separador, porRegistro: true }),
    armar('lanzamiento', m.lanzamiento[registro], { d, separador: m.lanzamiento.separador, porRegistro: true }),
    armar('firma', m.firma[registro], { d, separador: m.firma.separador, porRegistro: true }),
  ];

  const razonesPerfil: Razon[] = [
    { texto: t(valorDe(ctx.respuestas, 'G1') ? 'voz.razon.tratoG1' : 'voz.razon.tratoInterfaz', { trato: t(`voz.trato.${trato}`) }), preguntas: ['G1'] },
    razonRegistro,
  ];
  const g3 = texto(valorDe(ctx.respuestas, 'G3'));
  return { perfil, registro, rasgos, ejemplos: ejemplosDeVoz(ejes, trato, t), plataforma, esloganes, muestras, saludoPropio: g3 || undefined, razonesPerfil };
}
