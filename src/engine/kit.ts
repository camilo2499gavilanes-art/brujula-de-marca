// Motor del kit (sección "Entregables y exportación" del brief): índice de solidez, próximos pasos, indicadores,
// brief de logo, prompts para generadores de imágenes y tokens de diseño.
//
// Decisiones aprobadas (plan de la Fase 2) y valores iniciales calibrables:
// - Índice de solidez: los nueve ideales de Wheeler. Cada uno revisa unas condiciones ("partes"); todas → cumplido,
//   alguna → en camino, ninguna → pendiente. Solo cuentan las respuestas reales: un supuesto del modo Exprés no cumple.
// - Próximos pasos: los de H3 (registro ante la SIC, dominio y redes con el mismo nombre), los del nicho y los de producción.
// - Tipo de logo: según el largo del nombre (ver kit.json › logo).
import { IDEALES, KIT, arquetipoPorId, emocionPorId, nichoPorId, paletaPorId, preguntaPorId } from '../data';
import { traducir, type TratoUI } from '../i18n';
import type {
  ArchivoTokens, BriefLogo, IdIdeal, IdealSolidez, IndicadorKit, IndiceSolidez, ParTipografico, ParteIdeal, PasoKit,
  PasoTipografico, PropuestaApp, PromptLogo, Razon, Respuesta, Rol, TipoLogo, ValorColoresMarca, ValorCompetidores,
  ValorDeslizadores, ValorSector, ValorSiNo, ValorUnicidad, ValorValores, VozApp, IdiomaPrompt,
} from '../types';
import { deltaEOK, nombreDeColor, normalizarHex } from './colorUtil';
import { UMBRAL_PARECIDO, colorComunDelSector, type Contradiccion } from './contradictions';
import { MINIMO_TEXTO, contraste } from './contrast';
import { idsSupuestos } from './defaults';
import { listaHumana } from './explain';
import type { ResultadoPersonalidad } from './personality';
import { tieneValor, valorDe } from './recorrido';
import { pesoTitulo, pilaFuente, respaldosFuente } from './typography';
import { datosDeMarca } from './voice';

export interface ContextoKit {
  nombre: string;
  nicho: string;
  efectivas: Record<string, Respuesta>;
  personalidad: ResultadoPersonalidad;
  contradicciones: Contradiccion[];
  mantenidas?: string[];
  propuestaElegida?: string;
  tipografiaElegida?: { titulos: string; texto: string };
  activa: PropuestaApp;
  par: ParTipografico;
  escala: PasoTipografico[];
  voz: VozApp;
  trato: TratoUI;
  /** Parecido entre colores (ΔE OK, calibrable). */
  parecido?: number;
}

type T = (k: string, v?: Record<string, string | number>) => string;
const traductor = (trato: TratoUI): T => (k, v = {}) => traducir(k, v, trato);

/** Respuesta real: existe, no es "Aún no lo sé", no es un supuesto del nicho y tiene valor. */
export function esReal(efectivas: Record<string, Respuesta>, id: string): boolean {
  const r = efectivas[id];
  const p = preguntaPorId.get(id);
  return !!r && !!p && !r.noSeAun && !r.supuesto && tieneValor(p, r.valor);
}

const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const etiquetaOpcion = (pregunta: string, id: string) => preguntaPorId.get(pregunta)?.opciones?.find((o) => o.id === id)?.etiqueta ?? id;
const sinPunto = (s: string) => s.trim().replace(/[.;:,\s]+$/u, '');
const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ───────── Índice de solidez ─────────

function parte(t: T, id: string, hecha: boolean, preguntas: string[], extra: { ruta?: string; vars?: Record<string, string> } = {}): ParteIdeal {
  return { id, etiqueta: t(`kit.solidez.parte.${id}`, extra.vars), hecha, preguntas, ...(extra.ruta ? { ruta: extra.ruta } : {}) };
}

/** ¿El principal de la marca se distingue de los colores de la competencia (D2) o, sin D2, del color típico del sector? */
export function colorPropio(efectivas: Record<string, Respuesta>, principal: string, nicho: string, parecido = UMBRAL_PARECIDO): boolean {
  const d2 = ((valorDe(efectivas, 'D2') ?? {}) as Partial<ValorSector>).colores ?? [];
  const competencia = d2.map(normalizarHex).filter((x): x is string => !!x);
  if (competencia.length) return competencia.every((c) => deltaEOK(c, principal) >= parecido);
  const comun = colorComunDelSector(undefined, nicho, parecido);
  return !comun || deltaEOK(comun.hex, principal) >= parecido;
}

/** Prueba de unicidad de D4: hay competidores en D1 y ninguno podría decir la misma frase. */
export function unicidadPasa(efectivas: Record<string, Respuesta>): boolean {
  const d4 = valorDe(efectivas, 'D4') as ValorUnicidad | undefined;
  const nombres = ((valorDe(efectivas, 'D1') as ValorCompetidores | undefined)?.competidores ?? []).map((c) => c.nombre?.trim()).filter(Boolean);
  return !!d4 && nombres.length > 0 && nombres.every((n) => d4.pruebas?.[n] === false);
}

export function paletaLegible(p: PropuestaApp): boolean {
  const c = p.colores;
  return p.alertasDaltonismo.length === 0
    && contraste(c[p.textoSobrePrincipal], c.principal) >= MINIMO_TEXTO
    && contraste(c.neutro_oscuro, c.neutro_claro) >= MINIMO_TEXTO;
}

function partesDe(id: IdIdeal, ctx: ContextoKit, t: T): ParteIdeal[] {
  const ef = ctx.efectivas;
  const real = (p: string) => esReal(ef, p);
  switch (id) {
    case 'vision':
      return [parte(t, 'proposito', real('B1'), ['B1']), parte(t, 'vision', real('B6'), ['B6'])];
    case 'significado': {
      const b5 = real('B5') ? (valorDe(ef, 'B5') as ValorValores) : {};
      const valores = Object.keys(b5);
      const principal = real('E4') && !!(valorDe(ef, 'E4') as { principal?: string }).principal;
      return [
        parte(t, 'valores', valores.length >= 3, ['B5']),
        parte(t, 'comoSeNota', valores.length > 0 && valores.every((v) => typeof b5[v] === 'string' && b5[v].trim().length > 0), ['B5']),
        parte(t, 'personaje', principal, ['E4']),
      ];
    }
    case 'autenticidad':
      return [parte(t, 'historia', real('B2'), ['B2']), parte(t, 'pruebas', real('D5'), ['D5'])];
    case 'diferenciacion':
      return [
        parte(t, 'unicidad', real('D4') && !!(valorDe(ef, 'D4') as ValorUnicidad).diferencia?.trim(), ['D4']),
        parte(t, 'unicidadPropia', real('D4') && unicidadPasa(ef), ['D4', 'D1']),
        parte(t, 'colorPropio', colorPropio(ef, ctx.activa.colores.principal, ctx.nicho, ctx.parecido), ['D2'], { ruta: 'color' }),
      ];
    case 'durabilidad':
      return [
        parte(t, 'paletaElegida', !!ctx.propuestaElegida, [], { ruta: 'color' }),
        parte(t, 'letrasElegidas', !!ctx.tipografiaElegida, [], { ruta: 'tipografia' }),
      ];
    case 'coherencia': {
      if (ctx.contradicciones.length === 0) return [parte(t, 'sinTensiones', true, [])];
      const mantenidas = new Set(ctx.mantenidas ?? []);
      return ctx.contradicciones.map((c) => ({
        ...parte(t, 'tension', mantenidas.has(c.id), [...c.preguntas], { ruta: 'diagnostico', vars: { tension: t(`contradiccion.${c.id}.titulo`) } }),
        id: `tension_${c.id}`,
      }));
    }
    case 'flexibilidad':
      return [
        parte(t, 'dondeSeVe', real('H1'), ['H1']),
        parte(t, 'produccion', real('H2'), ['H2']),
        parte(t, 'legible', paletaLegible(ctx.activa), [], { ruta: 'color' }),
      ];
    case 'compromiso': {
      const h3 = real('H3') ? lista(valorDe(ef, 'H3')) : [];
      return [
        parte(t, 'registro', h3.includes('registro_sic'), ['H3']),
        parte(t, 'dominio', h3.includes('dominio'), ['H3']),
        parte(t, 'redes', h3.includes('redes'), ['H3']),
      ];
    }
    case 'valor':
      return [parte(t, 'senales', real('I1'), ['I1']), parte(t, 'beneficio', real('C3'), ['C3'])];
  }
}

const unicas = (xs: string[]) => [...new Set(xs)];

export function indiceSolidez(ctx: ContextoKit): IndiceSolidez {
  const t = traductor(ctx.trato);
  const ideales: IdealSolidez[] = IDEALES.map((def) => {
    const partes = partesDe(def.id, ctx, t);
    const hechas = partes.filter((p) => p.hecha);
    const faltan = partes.filter((p) => !p.hecha);
    const estado = faltan.length === 0 ? 'cumplido' : hechas.length > 0 ? 'en_camino' : 'pendiente';
    const etiquetas = (ps: ParteIdeal[]) => listaHumana(ps.map((p) => p.etiqueta));
    const razon: Razon = estado === 'cumplido'
      ? { texto: t('kit.solidez.razonCumplido', { hechas: etiquetas(hechas) }), preguntas: unicas(partes.flatMap((p) => p.preguntas)) }
      : {
        texto: hechas.length
          ? t('kit.solidez.razonEnCamino', { hechas: etiquetas(hechas), faltan: etiquetas(faltan) })
          : t('kit.solidez.razonPendiente', { faltan: etiquetas(faltan) }),
        preguntas: unicas(faltan.flatMap((p) => p.preguntas)),
      };
    return { id: def.id, nombre: def.nombre, idea: def.idea, estado, partes, razon };
  });
  return {
    ideales,
    cumplidos: ideales.filter((i) => i.estado === 'cumplido').length,
    enCamino: ideales.filter((i) => i.estado === 'en_camino').length,
    total: ideales.length,
  };
}

// ───────── Próximos pasos e indicadores ─────────

export function proximosPasos(ctx: ContextoKit): PasoKit[] {
  const t = traductor(ctx.trato);
  const ef = ctx.efectivas;
  const nicho = nichoPorId.get(ctx.nicho);
  const h3 = esReal(ef, 'H3') ? lista(valorDe(ef, 'H3')) : [];
  const h2 = lista(valorDe(ef, 'H2'));
  const pasos: PasoKit[] = [
    { id: 'registro', texto: t('kit.pasos.registro'), hecho: h3.includes('registro_sic'), preguntas: ['H3'], enlace: KIT.registroMarca },
    { id: 'dominio', texto: t('kit.pasos.dominio'), hecho: h3.includes('dominio'), preguntas: ['H3'] },
    { id: 'redes', texto: t('kit.pasos.redes'), hecho: h3.includes('redes'), preguntas: ['H3'] },
  ];
  const pendientes = Object.values(ef).filter((r) => r.noSeAun).length + idsSupuestos(ef).length;
  if (pendientes > 0) pasos.push({ id: 'pendientes', texto: t('kit.pasos.pendientes', { n: pendientes }), hecho: false, preguntas: [], ruta: 'diagnostico' });
  if (h2.includes('canva')) pasos.push({ id: 'canva', texto: t('kit.pasos.canva', { titulos: ctx.par.titulos, texto: ctx.par.texto }), hecho: false, preguntas: ['H2'] });
  if (h2.some((h) => KIT.logo.produccionSinDegradados.includes(h))) {
    const tecnicas = listaHumana(h2.filter((h) => KIT.logo.produccionSinDegradados.includes(h)).map((h) => minuscula(etiquetaOpcion('H2', h))));
    pasos.push({ id: 'unaTinta', texto: t('kit.pasos.unaTinta', { tecnicas }), hecho: false, preguntas: ['H2'] });
  }
  if (nicho) {
    pasos.push({ id: 'puntosContacto', texto: t('kit.pasos.puntosContacto', { puntos: sinPunto(nicho.puntosContacto) }), hecho: false, preguntas: ['A2'] });
    pasos.push({ id: 'errores', texto: t('kit.pasos.errores', { errores: sinPunto(nicho.errores) }), hecho: false, preguntas: ['A2'] });
    const colombia = ctx.trato === 'usted' ? nicho.colombiaUsted ?? nicho.colombia : nicho.colombia;
    if (colombia) pasos.push({ id: 'colombia', texto: colombia, hecho: false, preguntas: ['A2'], ...(nicho.fuentes?.[0] ? { enlace: nicho.fuentes[0] } : {}) });
  }
  pasos.push({ id: 'probar', texto: t('kit.pasos.probar'), hecho: false, preguntas: [] });
  return pasos;
}

export function indicadoresKit(ctx: ContextoKit): { delNicho: string; porSenal: IndicadorKit[]; supuesto: boolean } {
  const ef = ctx.efectivas;
  const sugeridos = KIT.indicadoresI1 as Record<string, string>;
  const porSenal = lista(valorDe(ef, 'I1')).filter((id) => sugeridos[id]).map((id) => ({ id, senal: etiquetaOpcion('I1', id), indicador: sugeridos[id] }));
  return { delNicho: sinPunto(nichoPorId.get(ctx.nicho)?.indicadores ?? ''), porSenal, supuesto: !!ef.I1?.supuesto };
}

// ───────── Brief de logo ─────────

// Palabras de enlace que no cuentan para el largo del nombre ("Sazón de la 5" son dos palabras).
const ENLACES = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'a', 'al', 'con', 'para', 'por', '&']);
const palabrasDe = (s: string) => s.trim().split(/\s+/).filter((p) => p && !ENLACES.has(p.toLowerCase()));
const letrasDe = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, '').length;

/** Tipo de marca sugerido según el nombre (A1). */
export function tipoDeLogo(nombre: string): TipoLogo | null {
  const n = nombre.trim();
  if (!n) return null;
  const palabras = palabrasDe(n).length;
  const letras = letrasDe(n);
  const r = KIT.logo;
  if (letras <= r.maxLetrasLogotipo && palabras <= r.maxPalabrasLogotipo) return 'logotipo';
  if (palabras >= r.minPalabrasMonograma || letras >= r.minLetrasMonograma) return 'monograma';
  return 'simbolo';
}

/** Polos de E2 marcados con fuerza (a 2 o más del centro), de más a menos marcado. */
function polosFuertes(efectivas: Record<string, Respuesta>): { id: string; etiqueta: string }[] {
  const e2 = (valorDe(efectivas, 'E2') ?? {}) as ValorDeslizadores;
  const def = preguntaPorId.get('E2')?.deslizadores ?? [];
  return def
    .filter((d) => typeof e2[d.id] === 'number' && Math.abs(e2[d.id] - 4) >= 2)
    .sort((a, b) => Math.abs(e2[b.id] - 4) - Math.abs(e2[a.id] - 4))
    .slice(0, 3)
    .map((d) => (e2[d.id] > 4 ? d.derecha : d.izquierda))
    .map((o) => ({ id: o.id, etiqueta: minuscula(o.etiqueta) }));
}

const ROLES_LOGO: Rol[] = ['principal', 'secundario', 'acento'];

function aTexto(t: T, b: Omit<BriefLogo, 'texto'>, tipoNombre: string): string {
  const seccion = (titulo: string, lineas: string[]) => (lineas.length ? [`${titulo}`, ...lineas.map((l) => `- ${l}`), ''] : []);
  return [
    t('kit.logo.tituloDoc', { marca: b.marca || t('kit.sinNombre') }),
    '',
    ...seccion(t('kit.logo.secciones.comunicar'), b.comunicar),
    t('kit.logo.secciones.tipo'),
    `- ${tipoNombre}`,
    ...b.razonesTipo.map((r) => `- ${r.texto}`),
    '',
    ...seccion(t('kit.logo.secciones.estilo'), b.estilo),
    ...seccion(t('kit.logo.secciones.colores'), b.colores.map((c) => `${t(`color.rol.${c.rol}`)}: ${c.nombre} ${c.hex}`)),
    t('kit.logo.secciones.tipografia'),
    `- ${t('kit.logo.tipografia', b.tipografia)}`,
    '',
    ...seccion(t('kit.logo.secciones.evitar'), b.evitar),
    ...seccion(t('kit.logo.secciones.aplicaciones'), b.aplicaciones),
    `${t('kit.logo.secciones.aviso')} ${b.aviso} ${KIT.registroMarca.url}`,
  ].join('\n').trim();
}

export function briefLogo(ctx: ContextoKit): BriefLogo {
  const t = traductor(ctx.trato);
  const ef = ctx.efectivas;
  const nicho = nichoPorId.get(ctx.nicho);
  const marca = ctx.nombre.trim();
  const texto = (clave: string) => ctx.voz.plataforma.find((x) => x.clave === clave);

  const comunicar: string[] = [];
  const proposito = texto('proposito');
  if (proposito && !proposito.faltan.length) comunicar.push(proposito.texto);
  if (ctx.voz.rasgos.length) comunicar.push(t('kit.logo.comunicar.rasgos', { rasgos: ctx.voz.rasgos.map((r) => r.texto).join('; ') }));
  const principal = ctx.personalidad.principal ? arquetipoPorId.get(ctx.personalidad.principal) : undefined;
  if (principal) comunicar.push(t('kit.logo.comunicar.personaje', { personaje: principal.nombre, descripcion: minuscula(sinPunto(principal.enPalabrasSimples)) }));
  const f1 = lista(valorDe(ef, 'F1')).map((e) => minuscula(emocionPorId.get(e)?.etiqueta ?? e));
  if (f1.length) comunicar.push(t('kit.logo.comunicar.emociones', { emociones: listaHumana(f1) }));
  const unicidad = texto('unicidad');
  if (unicidad && !unicidad.faltan.length) comunicar.push(unicidad.texto);

  const tipo = tipoDeLogo(marca) ?? 'simbolo';
  const razonesTipo: Razon[] = [{
    texto: t(marca ? `kit.logo.razonTipo.${tipo}` : 'kit.logo.razonTipo.sinNombre', { palabras: palabrasDe(marca).length, letras: letrasDe(marca) }),
    preguntas: ['A1'],
  }];
  const h1 = lista(valorDe(ef, 'H1'));
  const h2 = lista(valorDe(ef, 'H2'));
  const pequenos = [
    ...(h1[0] === 'redes' ? [minuscula(etiquetaOpcion('H1', 'redes'))] : []),
    ...h2.filter((h) => KIT.logo.produccionSinDegradados.includes(h)).map((h) => minuscula(etiquetaOpcion('H2', h))),
  ];
  if (pequenos.length) razonesTipo.push({ texto: t('kit.logo.razonCompacta', { donde: listaHumana(pequenos) }), preguntas: h1[0] === 'redes' ? ['H1', 'H2'] : ['H2'] });

  const estilo: string[] = [t('kit.logo.estilo.caracter', { caracter: ctx.par.caracter })];
  const polos = polosFuertes(ef);
  if (polos.length) estilo.push(t('kit.logo.estilo.polos', { polos: listaHumana(polos.map((p) => p.etiqueta)) }));
  estilo.push(t('kit.logo.estilo.unaTinta'), t('kit.logo.estilo.activoPropio'));

  const colores = ROLES_LOGO.map((rol) => ({ rol, nombre: nombreDeColor(ctx.activa.colores[rol]), hex: ctx.activa.colores[rol].toUpperCase() }));

  const evitar: string[] = [];
  const f2 = lista(valorDe(ef, 'F2'));
  if (f2.length) evitar.push(t('kit.logo.evitar.impresiones', { lista: listaHumana(f2.map((x) => etiquetaOpcion('F2', x))) }));
  const e3 = (valorDe(ef, 'E3') ?? { si: [], no: [] }) as ValorSiNo;
  if (e3.no?.length) evitar.push(t('kit.logo.evitar.nunca', { lista: listaHumana(e3.no.map((x) => etiquetaOpcion('E3', x))) }));
  const vetados = (((valorDe(ef, 'F4') ?? {}) as Partial<ValorColoresMarca>).vetados ?? []).map(normalizarHex).filter((x): x is string => !!x);
  if (vetados.length) evitar.push(t('kit.logo.evitar.vetados', { lista: listaHumana(vetados.map((h) => `${nombreDeColor(h)} ${h}`)) }));
  const d3 = ((valorDe(ef, 'D3') ?? {}) as ValorDeslizadores).encajar_destacar;
  if (nicho && ((typeof d3 === 'number' && d3 >= 6) || f2.includes('generico'))) evitar.push(t('kit.logo.evitar.codigos', { codigos: sinPunto(nicho.codigos) }));
  if (nicho) evitar.push(t('kit.logo.evitar.errores', { errores: sinPunto(nicho.errores) }));
  if (h2.some((h) => KIT.logo.produccionSinDegradados.includes(h))) evitar.push(t('kit.logo.evitar.degradados'));
  evitar.push(t('kit.logo.evitar.parecido'));

  const aplicaciones = h1.length ? h1.slice(0, 3).map((h) => etiquetaOpcion('H1', h)) : nicho ? [sinPunto(nicho.puntosContacto)] : [];

  const base = {
    marca, comunicar, tipo, razonesTipo, estilo, colores,
    tipografia: { titulos: ctx.par.titulos, texto: ctx.par.texto }, evitar, aplicaciones, aviso: t('kit.logo.aviso'),
  };
  return { ...base, texto: aTexto(t, base, t(`kit.logo.tipo.${tipo}`)) };
}

// ───────── Prompts para generadores ─────────

/** Rellena segmentos con {variables}; un segmento con una variable vacía se omite. */
export function llenarSegmentos(segmentos: string[], vars: Record<string, string>): string[] {
  return segmentos
    .filter((s) => [...s.matchAll(/\{(\w+)\}/g)].every((m) => (vars[m[1]] ?? '').trim().length > 0))
    .map((s) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k]));
}

const listaEn = (xs: string[]) => (xs.length <= 1 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function promptsLogo(ctx: ContextoKit, brief: BriefLogo): PromptLogo[] {
  const ef = ctx.efectivas;
  const ing = KIT.ingles;
  const rasgos = ctx.voz.rasgos.map((r) => r.id);
  const f1 = lista(valorDe(ef, 'F1'));
  const f2 = lista(valorDe(ef, 'F2'));
  const polos = polosFuertes(ef);
  const h2 = lista(valorDe(ef, 'H2'));
  const sinDegradados = h2.some((h) => KIT.logo.produccionSinDegradados.includes(h));
  const familia = ctx.par.familiaId ?? 'legibilidad';
  const categoriaEs = datosDeMarca(ef, ctx.nombre, ctx.nicho).categoria;
  const res: PromptLogo[] = [];
  for (const idioma of ['es', 'en'] as IdiomaPrompt[]) {
    const p = KIT.prompts[idioma];
    const en = idioma === 'en';
    const unir = en ? listaEn : listaHumana;
    const evitar = [
      ...f2.map((x) => (en ? (ing.evitar as Record<string, string>)[x] ?? x : etiquetaOpcion('F2', x))),
      ...(sinDegradados ? [p.sinDegradados] : []),
      p.parecido,
    ];
    const vars: Record<string, string> = {
      marca: brief.marca,
      tipo: brief.marca ? p.tipos[brief.tipo] : p.tipos.sinNombre,
      para: (brief.marca ? p.para.conNombre : p.para.sinNombre)
        .replace('{marca}', brief.marca)
        .replace('{categoria}', en ? (ing.nichos as Record<string, string>)[ctx.nicho] ?? ing.nichos._general : categoriaEs),
      rasgos: unir(rasgos.map((id) => (en ? (ing.palabras as Record<string, string>)[id] ?? id : etiquetaOpcion('E3', id)))),
      emociones: unir(f1.map((id) => (en ? (ing.emociones as Record<string, string>)[id] ?? id : minuscula(emocionPorId.get(id)?.etiqueta ?? id)))),
      estilo: [en ? (ing.caracter as Record<string, string>)[familia] ?? ctx.par.caracter : ctx.par.caracter,
        ...polos.map((x) => (en ? (ing.polos as Record<string, string>)[x.id] ?? x.etiqueta : x.etiqueta))].join(', '),
      colores: brief.colores.map((c) => (en ? `${c.hex} (${p.rolColor[c.rol as 'principal']})` : `${minuscula(c.nombre)} ${c.hex} (${p.rolColor[c.rol as 'principal']})`)).join(', '),
      evitar: unir(evitar),
    };
    for (const h of KIT.prompts.herramientas) {
      const segmentos = llenarSegmentos(p[h.id as 'ideogram'], vars);
      const texto = h.id === 'midjourney'
        ? `${segmentos.join(', ')} ${p.midjourneyParametros.replace('{evitar}', evitar.join(', '))}`
        : segmentos.join(' ');
      res.push({ herramienta: h.id, nombre: h.nombre, idioma, texto });
    }
  }
  return res;
}

// ───────── Tokens de diseño ─────────

const NOMBRE_ROL: Record<Rol, string> = { principal: 'principal', secundario: 'secundario', acento: 'acento', neutro_oscuro: 'neutro-oscuro', neutro_claro: 'neutro-claro' };
const ORDEN_ROLES: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];
const ORDEN_TAMANOS = ['display', 'h1', 'h2', 'h3', 'h4', 'cuerpo'] as const;
const hexMin = (h: string) => h.toLowerCase();
const rem = (px: number) => `${Math.round((px / 16) * 10000) / 10000}rem`;

interface ColorToken { nombre: string; hex: string; nota?: string }

/** Todos los colores como lista plana: rol, su escala de 50 a 900 y su tono para letras. */
export function coloresToken(p: PropuestaApp): ColorToken[] {
  const res: ColorToken[] = [];
  for (const rol of ORDEN_ROLES) {
    const n = NOMBRE_ROL[rol];
    res.push({ nombre: n, hex: hexMin(p.colores[rol]) });
    for (const [paso, hex] of Object.entries(p.escalas[rol] ?? {})) res.push({ nombre: `${n}-${paso}`, hex: hexMin(hex) });
    if (p.tonosTexto[rol]) res.push({ nombre: `${n}-texto`, hex: hexMin(p.tonosTexto[rol]!), nota: 'texto' });
  }
  return res;
}

function componentesSrgb(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round((v / 255) * 10000) / 10000);
}

export function generarTokens(ctx: ContextoKit, fecha: string): ArchivoTokens[] {
  const t = traductor(ctx.trato);
  const p = ctx.activa;
  const marca = ctx.nombre.trim() || t('kit.sinNombre');
  const familia = paletaPorId.get(p.familiaId)?.nombre ?? p.familiaId;
  const { titulos, texto } = ctx.par;
  const pesoT = pesoTitulo(titulos);
  const colores = coloresToken(p);
  const tamanos = ORDEN_TAMANOS.map((id) => ctx.escala.find((s) => s.id === id)!).filter(Boolean);
  const cabecera = t('kit.tokens.cabecera', { marca, fecha, familia, titulos, texto });
  const notaTexto = t('kit.tokens.notaTexto');

  // CSS
  const css = [
    `/* ${cabecera} */`,
    ':root {',
    ...colores.map((c) => `  --color-${c.nombre}: ${c.hex};${c.nota ? ` /* ${notaTexto} */` : ''}`),
    '',
    `  --fuente-titulos: ${pilaFuente(titulos)};`,
    `  --fuente-texto: ${pilaFuente(texto)};`,
    `  --peso-titulos: ${pesoT};`,
    '  --peso-texto: 400;',
    '',
    ...tamanos.map((s) => `  --tamano-${s.id}: ${rem(s.px)}; /* ${s.px} px · ${String(s.pt).replace('.', ',')} pt */`),
    '}',
    '',
  ].join('\n');

  // Tailwind v4
  const tw4 = [
    `/* ${cabecera} */`,
    `/* ${t('kit.tokens.usoTailwind4')} */`,
    '@theme {',
    ...colores.map((c) => `  --color-${c.nombre}: ${c.hex};`),
    '',
    `  --font-titulos: ${pilaFuente(titulos)};`,
    `  --font-texto: ${pilaFuente(texto)};`,
    `  --font-weight-titulos: ${pesoT};`,
    '',
    ...tamanos.map((s) => `  --text-${s.id}: ${rem(s.px)};`),
    '}',
    '',
  ].join('\n');

  // Tailwind v3
  const coloresV3: Record<string, string | Record<string, string>> = {};
  for (const rol of ORDEN_ROLES) {
    const n = NOMBRE_ROL[rol];
    const propios = colores.filter((c) => c.nombre.startsWith(`${n}-`) && /^\d+$|^texto$/.test(c.nombre.slice(n.length + 1)));
    coloresV3[n] = propios.length
      ? { DEFAULT: hexMin(p.colores[rol]), ...Object.fromEntries(propios.map((c) => [c.nombre.slice(n.length + 1), c.hex])) }
      : hexMin(p.colores[rol]);
  }
  const extend = {
    colors: coloresV3,
    fontFamily: { titulos: [titulos, ...respaldosFuente(titulos)], texto: [texto, ...respaldosFuente(texto)] },
    fontSize: Object.fromEntries(tamanos.map((s) => [s.id, rem(s.px)])),
    fontWeight: { titulos: String(pesoT) },
  };
  const tw3 = [
    `// ${cabecera}`,
    `// ${t('kit.tokens.usoTailwind3')}`,
    "/** @type {import('tailwindcss').Config} */",
    'module.exports = {',
    "  content: ['./index.html', './src/**/*.{html,js,jsx,ts,tsx}'],",
    '  theme: {',
    `    extend: ${JSON.stringify(extend, null, 2).replace(/\n/g, '\n    ')},`,
    '  },',
    '};',
    '',
  ].join('\n');

  // DTCG 2025.10
  const colorDtcg = (c: ColorToken) => ({
    $value: { colorSpace: 'srgb', components: componentesSrgb(c.hex), hex: c.hex },
    ...(c.nota ? { $description: notaTexto } : {}),
  });
  const grupoColor: Record<string, unknown> = { $type: 'color' };
  for (const rol of ORDEN_ROLES) {
    const n = NOMBRE_ROL[rol];
    const propios = colores.filter((c) => c.nombre.startsWith(`${n}-`) && /^\d+$|^texto$/.test(c.nombre.slice(n.length + 1)));
    const raiz = colores.find((c) => c.nombre === n)!;
    grupoColor[n] = propios.length
      ? { $root: colorDtcg(raiz), ...Object.fromEntries(propios.map((c) => [c.nombre.slice(n.length + 1), colorDtcg(c)])) }
      : colorDtcg(raiz);
  }
  const dtcg = {
    $description: cabecera,
    color: grupoColor,
    fuente: {
      $type: 'fontFamily',
      titulos: { $value: [titulos, ...respaldosFuente(titulos)] },
      texto: { $value: [texto, ...respaldosFuente(texto)] },
    },
    peso: { $type: 'fontWeight', titulos: { $value: pesoT }, texto: { $value: 400 } },
    tamano: {
      $type: 'dimension',
      ...Object.fromEntries(tamanos.map((s) => [s.id, { $value: { value: Math.round((s.px / 16) * 10000) / 10000, unit: 'rem' }, $description: `${s.px} px · ${s.pt} pt` }])),
    },
    tipografia: {
      $type: 'typography',
      ...Object.fromEntries(tamanos.map((s) => {
        const esTexto = s.id === 'cuerpo';
        return [s.id, {
          $value: {
            fontFamily: esTexto ? '{fuente.texto}' : '{fuente.titulos}',
            fontSize: `{tamano.${s.id}}`,
            fontWeight: esTexto ? '{peso.texto}' : '{peso.titulos}',
            letterSpacing: { value: 0, unit: 'px' },
            lineHeight: esTexto ? 1.5 : 1.2,
          },
        }];
      })),
    },
  };

  // Lista para Canva
  const conNombre = (rol: Rol) => `${t(`color.rol.${rol}`)} · ${nombreDeColor(p.colores[rol])} · ${p.colores[rol].toUpperCase()}`;
  const canva = [
    t('kit.tokens.canvaTitulo', { marca }),
    '',
    ...ORDEN_ROLES.map(conNombre),
    '',
    ...(Object.keys(p.tonosTexto).length ? [t('kit.tokens.canvaTonos'), ...ORDEN_ROLES.filter((r) => p.tonosTexto[r]).map((r) => `${t(`color.rol.${r}`)} · ${p.tonosTexto[r]!.toUpperCase()}`), ''] : []),
    t('kit.tokens.canvaLetras', { titulos, texto }),
    t('kit.tokens.canvaAviso'),
    '',
  ].join('\n');

  const base = (marca === t('kit.sinNombre') ? 'marca' : marca).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'marca';
  return [
    { id: 'css', archivo: `${base}-tokens.css`, tipo: 'text/css', contenido: css },
    { id: 'tailwind4', archivo: `${base}-tailwind-v4.css`, tipo: 'text/css', contenido: tw4 },
    { id: 'tailwind3', archivo: 'tailwind.config.js', tipo: 'text/javascript', contenido: tw3 },
    { id: 'dtcg', archivo: `${base}.tokens.json`, tipo: 'application/json', contenido: `${JSON.stringify(dtcg, null, 2)}\n` },
    { id: 'canva', archivo: `${base}-colores-canva.txt`, tipo: 'text/plain', contenido: canva },
  ];
}

// ───────── Todo junto ─────────

export function generarKit(ctx: ContextoKit) {
  const brief = briefLogo(ctx);
  return { solidez: indiceSolidez(ctx), pasos: proximosPasos(ctx), indicadores: indicadoresKit(ctx), brief };
}
