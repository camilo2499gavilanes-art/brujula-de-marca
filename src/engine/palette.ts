// Motor de paleta (sección "Cómo elige y adapta" del brief): puntúa las 14 familias, arma cuatro propuestas
// sin repetir familia y las adapta a la marca. Cada color sale con sus razones y cada propuesta con su contraste.
import type {
  EdicionPropuesta, Estrategia, FamiliaPaleta, ObjetivoColor, OrigenFijo, PasoEscala, PropuestaApp, PuntoMapa, Razon,
  Respuesta, Rol, ValorActivos, ValorColoresMarca, ValorDeslizadores, ValorSector,
} from '../types';
import { PALETAS, nichoPorId } from '../data';
import { traducir, type TratoUI } from '../i18n';
import { deltaEOK, nombreDeColor, normalizarHex } from './colorUtil';
import { colorComunDelSector } from './contradictions';
import { contraste, matrizContraste, MINIMO_TEXTO, tonoParaLetras } from './contrast';
import { confusionesPrincipalAcento } from './cvd';
import { listaHumana } from './explain';
import { aHex, aOk, CROMA_ACROMATICO, distanciaTonoHex, esAcromatico } from './oklch';
import { senalesDePregunta } from './personality';
import { valorDe } from './recorrido';
import { BRIEF, type Calibrado, type Valores } from './calibracion';

// Valores iniciales calibrables: viven en src/data/calibracion.json y cada función los lee de la calibración que recibe
// (por defecto, los del brief). Los que el brief no fija van marcados en CLAUDE.md.
export const BONO_NICHO = BRIEF.v['puntaje.bonoNicho'];
export const PENALIZACION_F2 = BRIEF.v['puntaje.penalizacionF2'];

export const ESTRATEGIAS: Estrategia[] = ['sector', 'diferencia', 'equilibrio', 'atrevida'];
const DE_MARCA: Rol[] = ['principal', 'secundario', 'acento'];
const NEUTROS: Rol[] = ['neutro_oscuro', 'neutro_claro'];

/** d = √(Δx² + Δy² + 0.5 Δc²); el peso del croma es calibrable. */
export const distanciaMapa = (a: PuntoMapa, b: PuntoMapa, pesoCroma = BRIEF.v['puntaje.pesoCroma']) =>
  Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + pesoCroma * (a.croma - b.croma) ** 2);

/** Penalizaciones de F2 sobre el punto de cada familia (umbrales del brief, calibrables). "Genérico" no penaliza: baja el peso del sector. */
export const REGLAS_F2: Record<string, (f: FamiliaPaleta, v?: Valores) => boolean> = {
  barato: (f, v = BRIEF.v) => f.punto.croma > v['f2.baratoCroma'] && f.punto.y < v['f2.baratoY'],
  frio: (f, v = BRIEF.v) => f.punto.x > v['f2.frioX'],
  infantil: (f, v = BRIEF.v) => f.id === 'juego_alegria' || (f.punto.y < v['f2.infantilY'] && f.punto.croma > v['f2.infantilCroma']),
  aburrido: (f, v = BRIEF.v) => f.punto.croma < v['f2.aburridoCroma'],
  agresivo: (f, v = BRIEF.v) => f.punto.croma > v['f2.agresivoCroma'] && f.punto.y > v['f2.agresivoY'],
  anticuado: (f, v = BRIEF.v) => f.punto.x < v['f2.anticuadoX'] && f.punto.y > v['f2.anticuadoY'],
  caotico: (f) => f.armonia.includes('triádica'),
  pretencioso: (f, v = BRIEF.v) => f.punto.y > v['f2.pretenciosoY'] && f.punto.croma < v['f2.pretenciosoCroma'],
};

const nombre = (hex: string) => `${nombreDeColor(hex)} ${hex}`;
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const hexes = (v: unknown) => ids(v).map(normalizarHex).filter((h): h is string => !!h);
const deslizador = (r: Record<string, Respuesta>, id: string, clave: string) => {
  const v = ((valorDe(r, id) ?? {}) as ValorDeslizadores)[clave];
  return typeof v === 'number' ? (v - 4) / 3 : 0;
};

export interface PuntajeFamilia {
  familia: FamiliaPaleta;
  puntaje: number;
  distancia: number;
  afin: boolean;
  bonus: number;
  penalizaciones: string[];
  vetados: string[];
}

export interface ContextoColor {
  respuestas: Record<string, Respuesta>;
  nicho: string;
  objetivo: ObjetivoColor;
  ediciones?: Partial<Record<Estrategia, EdicionPropuesta>>;
  trato?: TratoUI;
  cal?: Calibrado;
}

/** Bonos de familia de las opciones elegidas (p. ej. F5 → Raíz tropical +0.1). */
function bonosDeFamilias(respuestas: Record<string, Respuesta>, cal: Calibrado): Record<string, number> {
  const bonos: Record<string, number> = {};
  for (const p of cal.preguntas) {
    const r = respuestas[p.id];
    if (!r || r.noSeAun) continue;
    for (const s of senalesDePregunta(p, r.valor)) {
      if (s.factor <= 0) continue;
      for (const [f, v] of Object.entries(s.opcion.efectos?.bonusFamilias ?? {})) bonos[f] = (bonos[f] ?? 0) + v * s.factor;
    }
  }
  return bonos;
}

/** Puntaje = −distancia + 0.15 si es afín al nicho + bonos − penalizaciones de F2 y de colores vetados (F4). */
export function puntuarFamilias(ctx: Pick<ContextoColor, 'respuestas' | 'nicho' | 'objetivo' | 'cal'>): PuntajeFamilia[] {
  const cal = ctx.cal ?? BRIEF;
  const v = cal.v, parecido = v['color.parecido'];
  const afines = new Set(nichoPorId.get(ctx.nicho)?.familiasAfines ?? []);
  const f2 = ids(valorDe(ctx.respuestas, 'F2'));
  const vetados = hexes(((valorDe(ctx.respuestas, 'F4') ?? {}) as ValorColoresMarca).vetados);
  const bonos = bonosDeFamilias(ctx.respuestas, cal);
  return PALETAS.map((familia) => {
    const distancia = distanciaMapa(ctx.objetivo.punto, familia.punto, v['puntaje.pesoCroma']);
    const afin = afines.has(familia.id);
    const penalizaciones = f2.filter((id) => REGLAS_F2[id]?.(familia, v));
    const tocados = vetados.filter((h) => DE_MARCA.some((rol) => deltaEOK(h, familia.colores[rol]) < parecido));
    let castigoVetado = 0;
    for (const h of tocados) castigoVetado += deltaEOK(h, familia.colores.principal) < parecido ? v['puntaje.vetadoPrincipal'] : v['puntaje.vetadoOtro'];
    const bonus = bonos[familia.id] ?? 0;
    const puntaje = -distancia + (afin ? v['puntaje.bonoNicho'] : 0) + bonus - v['puntaje.penalizacionF2'] * penalizaciones.length - castigoVetado;
    return { familia, puntaje, distancia, afin, bonus, penalizaciones, vetados: tocados };
  }).sort((a, b) => b.puntaje - a.puntaje);
}

/** Dos principales "difieren" si sus tonos están a 60° o más; un gris frente a un color con tono también difiere. */
export function tonoDifiere(a: string, b: string, grados = BRIEF.v['adaptacion.tonoDiferencia']): boolean {
  const d = distanciaTonoHex(a, b);
  return d === null ? esAcromatico(a) !== esAcromatico(b) : d >= grados;
}

const PASOS: PasoEscala[] = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const L_PASO: Record<PasoEscala, number> = { 50: 0.97, 100: 0.94, 200: 0.88, 300: 0.8, 400: 0.71, 500: 0.62, 600: 0.53, 700: 0.44, 800: 0.35, 900: 0.26 };
const C_PASO: Record<PasoEscala, number> = { 50: 0.25, 100: 0.4, 200: 0.6, 300: 0.8, 400: 0.95, 500: 1, 600: 1, 700: 0.95, 800: 0.85, 900: 0.75 };

/** Escala de 50 a 900 con el tono y el croma del color, para usar en interfaces. */
export function escala(hex: string): Record<PasoEscala, string> {
  const o = aOk(hex);
  return Object.fromEntries(PASOS.map((p) => [p, aHex({ l: L_PASO[p], c: o.c * C_PASO[p], h: o.h })])) as Record<PasoEscala, string>;
}

/** 60-30-10 (neutro claro, principal, acento); 50-30-20 si la marca es expresiva (E2 Expresiva en 6 o más). */
export function proporciones(respuestas: Record<string, Respuesta>): Record<Rol, number> {
  const expresiva = deslizador(respuestas, 'E2', 'minimalista_expresiva') >= 2 / 3;
  return expresiva
    ? { neutro_claro: 50, principal: 30, acento: 20, secundario: 0, neutro_oscuro: 0 }
    : { neutro_claro: 60, principal: 30, acento: 10, secundario: 0, neutro_oscuro: 0 };
}

/** El color obligatorio: el de F4 o, si se renueva y se conservan los colores, el primero de A5. */
export function colorObligatorio(respuestas: Record<string, Respuesta>): { hex: string; pregunta: 'F4' | 'A5' } | null {
  const f4 = normalizarHex(((valorDe(respuestas, 'F4') ?? {}) as ValorColoresMarca).obligatorio ?? '');
  if (f4) return { hex: f4, pregunta: 'F4' };
  const a5 = (valorDe(respuestas, 'A5') ?? {}) as Partial<ValorActivos>;
  const primero = ids(a5.conservar).includes('colores') ? hexes(a5.colores)[0] : undefined;
  return primero ? { hex: primero, pregunta: 'A5' } : null;
}

interface Adaptacion {
  colores: Record<Rol, string>;
  fijos: Partial<Record<Rol, OrigenFijo>>;
  razonesColor: Record<Rol, Razon[]>;
  avisos: Razon[];
  acentosAlternativos: string[];
}

/** Cambia el principal y gira secundario y acento el mismo ángulo de tono, conservando su luminosidad y croma. */
function armonizar(c: Record<Rol, string>, nuevo: string, fijos: Partial<Record<Rol, OrigenFijo>>): boolean {
  const antes = aOk(c.principal), ahora = aOk(nuevo);
  c.principal = nuevo;
  if (antes.c < CROMA_ACROMATICO || ahora.c < CROMA_ACROMATICO) return false;
  const giro = ahora.h - antes.h;
  for (const rol of ['secundario', 'acento'] as Rol[]) {
    if (fijos[rol]) continue;
    const o = aOk(c[rol]);
    if (o.c >= CROMA_ACROMATICO) c[rol] = aHex({ ...o, h: o.h + giro });
  }
  return Math.abs(giro) > 1;
}

export function adaptar(familia: FamiliaPaleta, ctx: ContextoColor, estrategia: Estrategia, bloqueados: Partial<Record<Rol, string>> = {}): Adaptacion {
  const t = (k: string, v: Record<string, string | number> = {}) => traducir(k, v, ctx.trato ?? 'tu');
  const cv = (ctx.cal ?? BRIEF).v;
  const r = ctx.respuestas;
  const c: Record<Rol, string> = { ...familia.colores };
  const fijos: Partial<Record<Rol, OrigenFijo>> = {};
  const razonesColor = { principal: [], secundario: [], acento: [], neutro_oscuro: [], neutro_claro: [] } as Record<Rol, Razon[]>;
  const avisos: Razon[] = [];
  const acentosAlternativos: string[] = [];

  // 1. Color obligatorio (F4 o A5) y principal bloqueado a mano: reemplazan al principal y giran los demás.
  const obligatorio = colorObligatorio(r);
  const principalBloqueado = normalizarHex(bloqueados.principal ?? '');
  const nuevoPrincipal = principalBloqueado ?? obligatorio?.hex;
  if (nuevoPrincipal) {
    for (const rol of DE_MARCA) { const h = normalizarHex(bloqueados[rol] ?? ''); if (h && rol !== 'principal') { c[rol] = h; fijos[rol] = 'bloqueado'; } }
    const giro = armonizar(c, nuevoPrincipal, fijos);
    fijos.principal = principalBloqueado ? 'bloqueado' : 'obligatorio';
    if (!principalBloqueado && obligatorio) razonesColor.principal.push({ texto: t(`color.razon.obligatorio${obligatorio.pregunta}`), preguntas: [obligatorio.pregunta] });
    if (giro) for (const rol of ['secundario', 'acento'] as Rol[]) if (!fijos[rol]) razonesColor[rol].push({ texto: t('color.razon.giro'), preguntas: principalBloqueado ? [] : [obligatorio!.pregunta] });
  }
  // 2. Otros colores bloqueados a mano.
  for (const rol of [...DE_MARCA, ...NEUTROS]) {
    const h = normalizarHex(bloqueados[rol] ?? '');
    if (h && rol !== 'principal') { c[rol] = h; fijos[rol] = 'bloqueado'; }
  }
  for (const rol of Object.keys(fijos) as Rol[]) if (fijos[rol] === 'bloqueado') razonesColor[rol].push({ texto: t('color.razon.bloqueado'), preguntas: [] });

  // 3. Favoritos de F4: reemplazan al color de la familia que tengan a menos de 0.08; si no, quedan como acento alternativo.
  for (const fav of hexes(((valorDe(r, 'F4') ?? {}) as ValorColoresMarca).encanta)) {
    const libres = DE_MARCA.filter((rol) => !fijos[rol]);
    const cercano = libres.map((rol) => ({ rol, d: deltaEOK(fav, c[rol]) })).sort((a, b) => a.d - b.d)[0];
    if (cercano && cercano.d < cv['adaptacion.umbralFavorito']) {
      c[cercano.rol] = fav; fijos[cercano.rol] = 'favorito';
      razonesColor[cercano.rol].push({ texto: t('color.razon.favorito'), preguntas: ['F4'] });
    } else if (!Object.values(c).includes(fav)) acentosAlternativos.push(fav);
  }

  // 4. Ajustes por las escalas de personalidad (solo a los colores que no fijó la persona).
  const energia = deslizador(r, 'E2', 'tranquila_energica');
  const exclusiva = deslizador(r, 'E2', 'cercana_exclusiva');
  const delicada = Math.max(0, -deslizador(r, 'E2', 'delicada_robusta'));
  const atrevida = estrategia === 'atrevida';
  for (const rol of DE_MARCA) {
    const aclarar = rol !== 'principal' ? delicada : 0;
    if (fijos[rol] || (energia === 0 && exclusiva === 0 && aclarar === 0 && !atrevida)) continue;
    const o = aOk(c[rol]);
    o.c *= (1 + cv['adaptacion.ajusteCroma'] * energia) * (atrevida ? cv['adaptacion.cromaAtrevida'] : 1);
    o.l += cv['adaptacion.ajusteL'] * (aclarar - exclusiva);
    c[rol] = aHex(o);
    if (Math.abs(energia) >= 1 / 3) razonesColor[rol].push({ texto: t(energia > 0 ? 'color.razon.energica' : 'color.razon.tranquila'), preguntas: ['E2'] });
    if (Math.abs(exclusiva) >= 1 / 3) razonesColor[rol].push({ texto: t(exclusiva > 0 ? 'color.razon.exclusiva' : 'color.razon.cercana'), preguntas: ['E2'] });
    if (rol !== 'principal' && delicada >= 1 / 3) razonesColor[rol].push({ texto: t('color.razon.delicada'), preguntas: ['E2'] });
  }

  // 5. Atrevida: acento complementario del principal.
  if (atrevida && !fijos.acento && !esAcromatico(c.principal)) {
    const a = aOk(c.acento);
    c.acento = aHex({ ...a, c: Math.max(a.c, 0.08), h: aOk(c.principal).h + 180 });
    razonesColor.acento.push({ texto: t('color.razon.complementario'), preguntas: [] });
  }

  // 6. Neutros teñidos con el tono del principal, para dar cohesión.
  if (!esAcromatico(c.principal)) {
    const h = aOk(c.principal).h;
    const minimo = Math.min(cv['adaptacion.cromaNeutroMin'], cv['adaptacion.cromaNeutroMax']);
    const maximo = Math.max(cv['adaptacion.cromaNeutroMin'], cv['adaptacion.cromaNeutroMax']);
    for (const rol of NEUTROS) {
      if (fijos[rol]) continue;
      const o = aOk(c[rol]);
      c[rol] = aHex({ l: o.l, c: Math.min(maximo, Math.max(minimo, o.c)), h });
    }
  }

  // 7. Colores vetados (F4): si un color libre se parece a uno vetado, gira su tono hasta alejarse.
  const vetados = hexes(((valorDe(r, 'F4') ?? {}) as ValorColoresMarca).vetados);
  for (const rol of DE_MARCA) {
    if (fijos[rol] || !vetados.some((v) => deltaEOK(v, c[rol]) < cv['color.parecido'])) continue;
    const o = aOk(c[rol]);
    for (const giro of [30, -30, 60, -60, 90, -90, 120, -120, 180]) {
      const candidato = aHex({ ...o, h: o.h + giro });
      if (vetados.every((v) => deltaEOK(v, candidato) >= cv['color.parecido'])) {
        const antes = c[rol];
        c[rol] = candidato;
        avisos.push({ texto: t('color.aviso.vetadoEvitado', { antes: nombre(antes), ahora: nombre(candidato) }), preguntas: ['F4'] });
        break;
      }
    }
  }

  // 8. Criterio 3: los pares que se recomiendan para texto (neutro oscuro sobre neutro claro, y un neutro sobre el
  //    principal) llegan a 4.5:1. Si no, se mueve lo mínimo la luminosidad de un neutro libre: el oscuro solo se
  //    oscurece y el claro solo se aclara, así el otro par nunca empeora.
  // Primero se cuida el diseño de la familia: si los ajustes de E2 dejaron el principal sin 4.5:1 con el neutro que
  // la familia le pone encima, el principal devuelve lo mínimo de luminosidad (los ajustes son "hasta 0.08").
  if (!fijos.principal) {
    const texto = c[familia.textoSobrePrincipal];
    if (contraste(texto, c.principal) < MINIMO_TEXTO) {
      const ajustado = moverLHastaCumplir(c.principal, texto, aOk(texto).l > aOk(c.principal).l ? -1 : 1, cv['adaptacion.limiteLPrincipal']);
      if (ajustado) c.principal = ajustado;
    }
  }
  if (contraste(c.neutro_oscuro, c.neutro_claro) < MINIMO_TEXTO) {
    for (const rol of NEUTROS) {
      if (fijos[rol]) continue;
      const otro: Rol = rol === 'neutro_oscuro' ? 'neutro_claro' : 'neutro_oscuro';
      const ajustado = neutroQueCumple(c[rol], c[otro], rol);
      if (ajustado) { c[rol] = ajustado; break; }
    }
  }
  if (contraste(c[textoSobre(c)], c.principal) < MINIMO_TEXTO) {
    const opciones = NEUTROS.filter((rol) => !fijos[rol])
      .map((rol) => ({ rol, hex: neutroQueCumple(c[rol], c.principal, rol) }))
      .filter((o): o is { rol: Rol; hex: string } => !!o.hex)
      .sort((a, b) => Math.abs(aOk(a.hex).l - aOk(c[a.rol]).l) - Math.abs(aOk(b.hex).l - aOk(c[b.rol]).l));
    if (opciones[0]) c[opciones[0].rol] = opciones[0].hex;
  }
  return { colores: c, fijos, razonesColor, avisos, acentosAlternativos };
}

/** El neutro que más contraste da sobre el principal. */
export const textoSobre = (c: Record<Rol, string>): 'neutro_oscuro' | 'neutro_claro' =>
  contraste(c.neutro_claro, c.principal) >= contraste(c.neutro_oscuro, c.principal) ? 'neutro_claro' : 'neutro_oscuro';

/**
 * Mueve la luminosidad OKLCH de un color (mismo tono y croma) en una dirección, lo mínimo para llegar a 4.5:1
 * contra `otro`, sin pasar de `limite`. Null si ni en el límite llega.
 */
export function moverLHastaCumplir(hex: string, otro: string, direccion: -1 | 1, limite = 1): string | null {
  if (contraste(hex, otro) >= MINIMO_TEXTO) return hex;
  const o = aOk(hex);
  const fin = Math.min(1, Math.max(0, o.l + direccion * limite));
  if (contraste(aHex({ ...o, l: fin }), otro) < MINIMO_TEXTO) return null;
  let cumple = fin, falla = o.l;
  for (let i = 0; i < 30; i++) {
    const medio = (cumple + falla) / 2;
    if (contraste(aHex({ ...o, l: medio }), otro) >= MINIMO_TEXTO) cumple = medio; else falla = medio;
  }
  // El paso a HEX redondea: si quedó justo por debajo, se corre un poco más.
  let candidato = aHex({ ...o, l: cumple });
  for (let paso = 0; paso < 40 && contraste(candidato, otro) < MINIMO_TEXTO; paso++) {
    cumple = Math.min(1, Math.max(0, cumple + direccion * 0.005));
    candidato = aHex({ ...o, l: cumple });
  }
  return contraste(candidato, otro) >= MINIMO_TEXTO ? candidato : null;
}

/** Variante del neutro que llega a 4.5:1 contra `otro`: el neutro oscuro solo baja y el claro solo sube. */
export const neutroQueCumple = (hex: string, otro: string, rol: Rol) => moverLHastaCumplir(hex, otro, rol === 'neutro_oscuro' ? -1 : 1);


function armarPropuesta(
  estrategia: Estrategia, elegido: PuntajeFamilia, ctx: ContextoColor, comun: ReturnType<typeof colorComunDelSector>,
  edicion: EdicionPropuesta | undefined, recomendada: boolean,
): PropuestaApp {
  const t = (k: string, v: Record<string, string | number> = {}) => traducir(k, v, ctx.trato ?? 'tu');
  const { familia } = elegido;
  const a = adaptar(familia, ctx, estrategia, edicion?.bloqueados);
  const c = a.colores;
  const nicho = nichoPorId.get(ctx.nicho);
  const preguntasObjetivo = [...new Set(ctx.objetivo.razones.flatMap((r) => r.preguntas))];
  const cv = (ctx.cal ?? BRIEF).v;

  // Razón de la estrategia: por qué esta familia y no otra.
  const razones: Razon[] = [];
  if (estrategia === 'sector') razones.push({ texto: t(elegido.afin ? 'color.estrategia.sectorRazon' : 'color.estrategia.sectorSinNicho', { nicho: nicho?.nombreCorto ?? '' }), preguntas: ['A2'] });
  if (estrategia === 'diferencia') {
    // Se mide sobre el principal final: si la persona lo fijó, la diferencia la ponen los demás colores.
    const preguntas = [comun?.origen === 'D2' ? 'D2' : 'A2'];
    const grados = comun ? distanciaTonoHex(c.principal, comun.hex) : null;
    let clave = 'diferenciaSinDatos';
    if (comun && a.fijos.principal && !tonoDifiere(c.principal, comun.hex, cv['adaptacion.tonoDiferencia'])) clave = 'diferenciaFijo';
    else if (comun && grados === null) clave = 'diferenciaGris';
    else if (comun) clave = comun.origen === 'D2' ? 'diferenciaD2' : 'diferenciaNicho';
    razones.push({ texto: t(`color.estrategia.${clave}`, { grados: Math.round(grados ?? 0), color: comun ? nombre(comun.hex) : '' }), preguntas: clave === 'diferenciaSinDatos' ? ['D2'] : preguntas });
  }
  if (estrategia === 'equilibrio') razones.push({ texto: t('color.estrategia.equilibrioRazon'), preguntas: preguntasObjetivo });
  if (estrategia === 'atrevida') razones.push({ texto: t('color.estrategia.atrevidaRazon'), preguntas: preguntasObjetivo });
  razones.push({ texto: t('color.razon.transmite', { familia: familia.nombre, transmite: listaHumana(familia.transmite) }), preguntas: preguntasObjetivo });
  if (elegido.bonus > 0) razones.push({ texto: t('color.razon.raices', { familia: familia.nombre }), preguntas: ['F5'] });

  // Cada color lleva al menos una razón: si no la tiene por un ajuste, la de su familia.
  const preguntasEstrategia = razones[0].preguntas;
  for (const rol of [...DE_MARCA, ...NEUTROS]) {
    if (!a.fijos[rol]) a.razonesColor[rol].unshift({ texto: t(`color.razon.rol.${rol}`, { familia: familia.nombre }), preguntas: preguntasEstrategia });
  }

  // Texto sobre el principal: el neutro que más contraste da.
  const textoSobrePrincipal = textoSobre(c);
  const ratioTexto = contraste(c[textoSobrePrincipal], c.principal);
  const avisos = [...a.avisos];
  if (contraste(c.neutro_oscuro, c.neutro_claro) < MINIMO_TEXTO) avisos.push({ texto: t('color.aviso.contrasteNeutros'), preguntas: [] });
  if (ratioTexto < MINIMO_TEXTO) avisos.push({ texto: t('color.aviso.contrastePrincipal', { color: nombreDeColor(c.principal) }), preguntas: [] });
  const competidores = hexes(((valorDe(ctx.respuestas, 'D2') ?? {}) as ValorSector).colores);
  const parecido = competidores.find((h) => deltaEOK(h, c.principal) < cv['color.parecido']);
  if (parecido) avisos.push({ texto: t('color.aviso.competencia', { color: nombre(parecido) }), preguntas: ['D2'] });

  const tonosTexto: Partial<Record<Rol, string>> = {};
  for (const rol of DE_MARCA) { const tono = tonoParaLetras(c[rol], c.neutro_claro); if (tono) tonosTexto[rol] = tono; }
  const bloqueados = Object.fromEntries(Object.keys(edicion?.bloqueados ?? {}).map((rol) => [rol, true])) as Partial<Record<Rol, boolean>>;

  return {
    id: estrategia,
    estrategia,
    familiaId: familia.id,
    colores: c,
    bloqueados,
    tonosTexto,
    proporciones: proporciones(ctx.respuestas),
    contraste: matrizContraste(c),
    alertasDaltonismo: confusionesPrincipalAcento(c.principal, c.acento).map((v) => t('color.aviso.daltonismo', { vision: t(`color.vision.${v}`) })),
    razones,
    puntaje: elegido.puntaje,
    recomendada,
    fijos: a.fijos,
    textoSobrePrincipal,
    escalas: Object.fromEntries(DE_MARCA.map((rol) => [rol, escala(c[rol])])),
    acentosAlternativos: a.acentosAlternativos,
    razonesColor: a.razonesColor,
    avisos,
  };
}

/** Estrategia que se recomienda: "Tu diferencia" si la marca quiere destacar (D3 ≥ 6, calibrable) o no quiere verse genérica. */
export function estrategiaRecomendada(respuestas: Record<string, Respuesta>, cal: Calibrado = BRIEF): Estrategia {
  const d3 = ((valorDe(respuestas, 'D3') ?? {}) as ValorDeslizadores).encajar_destacar;
  const destacar = typeof d3 === 'number' && d3 >= cal.v['adaptacion.destacarDesde'];
  return destacar || ids(valorDe(respuestas, 'F2')).includes('generico') ? 'diferencia' : 'equilibrio';
}

/** Las cuatro propuestas, sin repetir familia. "Otra opción" (variante) recorre las siguientes candidatas. */
export function generarPropuestas(ctx: ContextoColor): PropuestaApp[] {
  const cal = ctx.cal ?? BRIEF;
  const ranking = puntuarFamilias(ctx);
  const afines = new Set(nichoPorId.get(ctx.nicho)?.familiasAfines ?? []);
  const comun = colorComunDelSector(((valorDe(ctx.respuestas, 'D2') ?? {}) as ValorSector).colores, ctx.nicho, cal.v['color.parecido']);
  const conRespaldo = (lista: PuntajeFamilia[]) => (lista.length ? lista : ranking);
  const candidatas: Record<Estrategia, PuntajeFamilia[]> = {
    sector: conRespaldo(ranking.filter((r) => afines.has(r.familia.id))),
    diferencia: conRespaldo(comun ? ranking.filter((r) => tonoDifiere(r.familia.colores.principal, comun.hex, cal.v['adaptacion.tonoDiferencia'])) : ranking),
    equilibrio: ranking,
    atrevida: ranking.slice(1),
  };
  const recomendada = estrategiaRecomendada(ctx.respuestas, cal);
  const usadas = new Set<string>();
  return ESTRATEGIAS.map((estrategia) => {
    const edicion = ctx.ediciones?.[estrategia];
    const libres = candidatas[estrategia].filter((r) => !usadas.has(r.familia.id));
    const lista = libres.length ? libres : ranking.filter((r) => !usadas.has(r.familia.id));
    const elegido = lista[(edicion?.variante ?? 0) % lista.length];
    usadas.add(elegido.familia.id);
    return armarPropuesta(estrategia, elegido, ctx, comun, edicion, estrategia === recomendada);
  });
}

/** La propuesta que manda en el resto del kit: la elegida o, si no hay, la recomendada. */
export function propuestaActiva(propuestas: PropuestaApp[], elegida?: string): PropuestaApp {
  return propuestas.find((p) => p.estrategia === elegida) ?? propuestas.find((p) => p.recomendada) ?? propuestas[0];
}
