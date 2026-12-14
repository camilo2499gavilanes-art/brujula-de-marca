// Datos del manual básico en PDF (sección "Entregables" del brief), ya resueltos en texto: el documento solo los dibuja.
// Sin React, para probarlo en Node. Los supuestos del modo Exprés y lo que falta por responder van marcados en cada línea.
import { DIMENSIONES_DEF, KIT, arquetipoPorId, nichoPorId, preguntaPorId } from '../../data';
import { nombreDeColor } from '../../engine/colorUtil';
import { MINIMO_GRANDE, MINIMO_TEXTO, textoRatio } from '../../engine/contrast';
import { idsSupuestos } from '../../engine/defaults';
import { esReal } from '../../engine/kit';
import { formatoCmyk, formatoOklch, formatoRgb } from '../../engine/oklch';
import { estaRespondida, tieneValor, valorDe } from '../../engine/recorrido';
import { FRASE_PRUEBA, pesoTitulo } from '../../engine/typography';
import { lista, traducir } from '../../i18n';
import { carasPrisma } from '../diagnosis/prismaDatos';
import { resumenRespuesta } from '../questionnaire/resumen';
import type { Analisis } from '../../store/useAnalisis';
import type { EstadoIdeal, PasoEscala, ProyectoGuardado, Rol, TextoMarca, ValorValores } from '../../types';

/** Fecha en español para portadas y pies: 14 de diciembre de 2026. */
export const fechaLarga = (d = new Date()) => d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });

export type MarcaLinea = 'supuesto' | 'pendiente';
/** Una línea del manual: etiqueta opcional, texto y si es un supuesto o falta por responder. */
export interface Linea { etiqueta?: string; texto: string; marca?: MarcaLinea }

export interface ColorManual {
  rol: Rol; rolNombre: string; nombre: string; hex: string; rgb: string; cmyk: string; oklch: string; proporcion: number;
  escala?: { paso: PasoEscala; hex: string }[];
  paraLetras?: string;
  razon?: string;
}
export interface ParManual { texto: string; fondo: string; hexTexto: string; hexFondo: string; ratio: string; nivel: string; apto: 'texto' | 'grande' | 'no' }

export interface PiezaManual { nombre: string; imagen?: string; ancho?: number; alto?: number }

export interface DatosManual {
  marca: string;
  titulo: string;
  fecha: string;
  eslogan: string;
  consultor: string;
  logo?: string;
  preparadoPor?: string;
  /** Aviso de la portada cuando hay supuestos o pendientes. */
  nota?: string;
  etiquetas: { supuesto: string; pendiente: string; pagina: string; contenido: string; marca: string };
  contenido: string[];
  colores: Record<Rol, string>;
  textoSobrePrincipal: string;
  fuentes: { titulos: string; texto: string; pesoTitulos: number };
  secciones: {
    plataforma: { titulo: string; intro: string; lineas: Linea[] };
    publico: { titulo: string; intro: string; lineas: Linea[] };
    posicionamiento: { titulo: string; intro: string; lineas: Linea[] };
    personalidad: {
      titulo: string; intro: string;
      dimensiones: { id: string; nombre: string; valor: number }[];
      resumenRadar: string;
      arquetipos: { rol: string; nombre: string; motivacion: string; simple: string; frase: string }[];
      lineas: Linea[];
    };
    prisma: { titulo: string; intro: string; emisor: string; receptor: string; caras: { nombre: string; desc: string; lineas: Linea[]; colores: string[] }[] };
    paleta: { titulo: string; intro: string; colores: ColorManual[]; proporciones: string; escalas: string; paraLetras: string; nota: string; etiquetas: { hex: string; rgb: string; cmyk: string; oklch: string } };
    usos: { titulo: string; intro: string; correctos: ParManual[]; incorrectos: ParManual[]; tituloCorrectos: string; tituloIncorrectos: string; reglas: string[]; muestra: string };
    tipografia: {
      titulo: string; intro: string; titulos: string; texto: string; caracter: string; frase: string; parrafo: string;
      escala: { id: string; nombre: string; px: number; pt: number }[]; escalaTitulo: string; escalaNota: string; columnas: [string, string, string];
      reglas: string[]; razon?: string; etiquetaTitulos: string; etiquetaTexto: string;
    };
    voz: {
      titulo: string; intro: string; trato: string; rasgos: string[]; ejes: { nombre: string; izquierda: string; derecha: string; valor: number }[];
      ejemplos: { situacion: string; si: string; no: string }[]; palabras: Linea[]; muestras: Linea[];
      etiquetas: { rasgos: string; ejes: string; asiSi: string; asiNo: string; ejemplos: string; muestras: string };
    };
    aplicaciones: { titulo: string; intro: string; piezas: PiezaManual[]; lineas: Linea[]; sinImagen: string };
    solidez: { titulo: string; intro: string; total: string; ideales: { nombre: string; estado: EstadoIdeal; estadoTexto: string; razon: string }[]; fuente: string };
    pasos: { titulo: string; intro: string; pasos: { texto: string; url?: string; urlTexto?: string }[]; indicadoresTitulo: string; indicadores: Linea[] };
    pendientes?: { titulo: string; intro: string; supuestos: Linea[]; faltan: Linea[]; tituloSupuestos: string; tituloFaltan: string };
  };
}

export interface EntradaManual {
  proyecto: ProyectoGuardado;
  analisis: Analisis;
  consultor: string;
  logo?: string;
  mostrarPasion: boolean;
  fecha: string;
  piezas?: PiezaManual[];
}

const ROLES: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];
const PASOS: PasoEscala[] = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
/** Recorta textos muy largos escritos por la persona para que el manual no pase de 14 páginas. */
export const recortar = (s: string, max = 420) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

export function datosManual(e: EntradaManual): DatosManual {
  const { proyecto: p, analisis: a } = e;
  const trato = p.tratoInterfaz;
  const t = (k: string, v: Record<string, string | number> = {}) => traducir(k, v, trato);
  const ef = a.efectivas;
  const supuestos = idsSupuestos(ef);
  const titulo = (id: string) => preguntaPorId.get(id)?.titulo ?? id;
  const marcaDe = (ids: string[]): MarcaLinea | undefined => (ids.some((id) => supuestos.includes(id)) ? 'supuesto' : undefined);
  const falta = (ids: string[], etiqueta?: string): Linea => ({ etiqueta, texto: t('manual.falta', { preguntas: ids.map((id) => `${id} · ${titulo(id)}`).join(', ') }), marca: 'pendiente' });
  const valor = (id: string) => { const r = ef[id]; return r && !r.noSeAun && tieneValor(preguntaPorId.get(id)!, r.valor) ? r.valor : undefined; };
  /** Una respuesta resumida, marcada si es supuesto, o la tarea de responderla. */
  const respuesta = (id: string, etiqueta = titulo(id)): Linea => {
    const v = valor(id);
    if (v === undefined) return falta([id], etiqueta);
    return { etiqueta, texto: recortar(resumenRespuesta(preguntaPorId.get(id)!, v)), marca: marcaDe([id]) };
  };
  const deVoz = (x: TextoMarca | undefined, etiqueta: string): Linea => {
    if (!x) return { etiqueta, texto: '' };
    if (!x.texto) return falta(x.faltan.length ? x.faltan : ['B1'], etiqueta);
    return { etiqueta, texto: recortar(x.texto, 700), marca: x.editado ? undefined : marcaDe(x.razones.flatMap((r) => r.preguntas)) };
  };
  const plataforma = (clave: string) => a.voz.plataforma.find((x) => x.clave === clave);
  const eslogan = a.voz.esloganes[Math.min(p.esloganElegido ?? 0, a.voz.esloganes.length - 1)];
  const nombre = p.nombre || t('kit.sinNombre');

  // ── Plataforma
  const b5 = (valorDe(ef, 'B5') ?? {}) as ValorValores;
  const valores = esReal(ef, 'B5') || ef.B5?.supuesto
    ? Object.entries(b5).map(([id, como]) => ({ etiqueta: preguntaPorId.get('B5')?.opciones?.find((o) => o.id === id)?.etiqueta ?? id, como }))
    : [];
  const lineasPlataforma: Linea[] = [
    deVoz(plataforma('proposito'), t('verbal.clave.proposito')),
    deVoz(plataforma('mision'), t('verbal.clave.mision')),
    valor('B6') !== undefined ? { etiqueta: t('kit.plataforma.vision'), texto: recortar(String(valor('B6'))), marca: marcaDe(['B6']) } : falta(['B6'], t('kit.plataforma.vision')),
    ...(valores.length
      ? valores.map((v, i) => ({ etiqueta: i === 0 ? t('kit.plataforma.valores') : undefined, texto: v.como ? `${v.etiqueta}: ${recortar(v.como, 200)}` : v.etiqueta, marca: marcaDe(['B5']) }))
      : [falta(['B5'], t('kit.plataforma.valores'))]),
  ];

  // ── Público
  const lineasPublico = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'].map((id) => respuesta(id));

  // ── Posicionamiento
  const lineasPosicionamiento: Linea[] = [
    deVoz(plataforma('posicionamiento'), t('verbal.clave.posicionamiento')),
    deVoz(plataforma('unicidad'), t('verbal.clave.unicidad')),
    deVoz(plataforma('promesa'), t('verbal.clave.promesa')),
    eslogan ? { etiqueta: t('kit.plataforma.eslogan'), texto: eslogan.texto } : falta(['E4'], t('kit.plataforma.eslogan')),
    deVoz(plataforma('pitch'), t('verbal.clave.pitch')),
  ];

  // ── Personalidad
  const per = a.personalidad;
  const dims = DIMENSIONES_DEF.filter((d) => d.id !== 'pasion' || e.mostrarPasion).map((d) => ({ id: d.id, nombre: d.nombre, valor: Math.round(per.dimensiones[d.id]) }));
  const arquetipos = ([['principal', per.principal], ['secundario', per.secundario]] as const)
    .filter(([, id]) => id)
    .map(([rol, id]) => {
      const def = arquetipoPorId.get(id!)!;
      return { rol: t(`diagnostico.${rol}`), nombre: def.nombre, motivacion: t(`diagnostico.motivacion.${def.motivacion}`), simple: def.enPalabrasSimples, frase: def.frase };
    });
  const lineasPersonalidad: Linea[] = [respuesta('E3'), respuesta('E2')];

  // ── Prisma
  const caras = carasPrisma(ef, (k, v) => t(k, v)).map((c) => {
    const [nombreCara, desc] = lista(`diagnostico.faceta.${c.id}`);
    const lineas: Linea[] = c.items.filter((x) => x.texto).map((x) => ({ texto: recortar(x.texto!, 220), marca: x.supuesto ? 'supuesto' : undefined }));
    if (!c.items.length && c.faltan.length) lineas.push(falta(c.faltan));
    return { nombre: nombreCara, desc, lineas, colores: c.items.filter((x) => x.hex).map((x) => x.hex!) };
  });

  // ── Paleta
  const pr = a.color.activa;
  const colores: ColorManual[] = ROLES.map((rol) => {
    const hex = pr.colores[rol];
    const escala = pr.escalas[rol];
    return {
      rol, rolNombre: t(`color.rol.${rol}`), nombre: nombreDeColor(hex), hex: hex.toUpperCase(),
      rgb: formatoRgb(hex).slice(4, -1), cmyk: formatoCmyk(hex), oklch: formatoOklch(hex), proporcion: pr.proporciones[rol],
      ...(escala ? { escala: PASOS.map((paso) => ({ paso, hex: escala[paso].toUpperCase() })) } : {}),
      ...(pr.tonosTexto[rol] ? { paraLetras: pr.tonosTexto[rol]!.toUpperCase() } : {}),
      ...(pr.razonesColor[rol]?.[0] ? { razon: pr.razonesColor[rol]![0].texto } : {}),
    };
  });
  const proporciones = ROLES.filter((r) => pr.proporciones[r] > 0).sort((x, y) => pr.proporciones[y] - pr.proporciones[x])
    .map((r) => `${pr.proporciones[r]} % ${t(`color.rol.${r}`).toLowerCase()}`).join(' · ');

  // ── Usos: pares de contraste, de mejor a peor
  const pares: ParManual[] = pr.contraste.map((c) => {
    const [texto, fondo] = c.par;
    return {
      texto: t(`color.rol.${texto}`), fondo: t(`color.rol.${fondo}`), hexTexto: pr.colores[texto], hexFondo: pr.colores[fondo],
      ratio: textoRatio(c.ratio), nivel: t(`color.lab.niveles.${c.nivel}`),
      apto: c.ratio >= MINIMO_TEXTO ? 'texto' : c.ratio >= MINIMO_GRANDE ? 'grande' : 'no',
    } satisfies ParManual;
  });
  const ordenados = [...pr.contraste].map((c, i) => ({ c, x: pares[i] })).sort((m, n) => n.c.ratio - m.c.ratio);
  const correctos = ordenados.filter((o) => o.x.apto === 'texto').slice(0, 4).map((o) => o.x);
  const incorrectos = ordenados.filter((o) => o.x.apto === 'no').slice(-3).reverse().map((o) => o.x);

  // ── Tipografía
  const par = a.tipografia.activo;
  const escala = a.tipografia.escala.map((x) => ({ id: x.id, nombre: t(`tipografia.escala.paso.${x.id}`), px: x.px, pt: x.pt }));

  // ── Voz
  const voz = a.voz;
  const ejes = (['humor', 'formalidad', 'respeto', 'entusiasmo'] as const).map((id) => ({
    nombre: t(`voz.eje.${id}.nombre`), izquierda: t(`voz.eje.${id}.izquierda`), derecha: t(`voz.eje.${id}.derecha`), valor: voz.perfil.ejes[id],
  }));
  const palabras: Linea[] = [
    voz.perfil.palabrasSi.length ? { etiqueta: t('voz.palabrasSi'), texto: voz.perfil.palabrasSi.join(', '), marca: marcaDe(['E3', 'G4']) } : falta(['E3'], t('voz.palabrasSi')),
    ...(voz.perfil.palabrasNo.length ? [{ etiqueta: t('voz.palabrasNo'), texto: voz.perfil.palabrasNo.join(', ') }] : []),
  ];
  const muestra = (clave: string) => deVoz(voz.muestras.find((x) => x.clave === clave), t(`verbal.clave.${clave}`));

  // ── Aplicaciones
  const nicho = nichoPorId.get(p.nicho);
  const legal = trato === 'usted' ? (nicho?.colombiaUsted ?? nicho?.colombia) : nicho?.colombia;
  const lineasAplicaciones: Linea[] = [
    respuesta('H1', t('manual.aplicaciones.primero')),
    ...(nicho ? [{ etiqueta: t('manual.aplicaciones.puntos'), texto: nicho.puntosContacto }] : []),
    ...(legal ? [{ etiqueta: t('manual.aplicaciones.legal'), texto: legal }] : []),
  ];

  // ── Solidez y pasos
  const s = a.kit.solidez;
  const ind = a.kit.indicadores;
  const indicadores: Linea[] = [
    ...(ind.porSenal.length
      ? ind.porSenal.map((x) => ({ etiqueta: x.senal, texto: x.indicador, marca: ind.supuesto ? 'supuesto' as const : undefined }))
      : [falta(['I1'])]),
    ...(ind.delNicho ? [{ texto: t('kit.indicadores.delNicho', { indicadores: ind.delNicho }) }] : []),
  ];

  // ── Supuestos y pendientes
  const recorrido = a.recorrido.filter((q) => !q.id.startsWith('A'));
  const faltanIds = recorrido.filter((q) => p.respuestas[q.id]?.noSeAun || (!supuestos.includes(q.id) && !estaRespondida(q, p.respuestas[q.id]))).map((q) => q.id);
  // En Exprés, las preguntas fuera del recorrido que no tienen supuesto también quedan por responder.
  const fuera = p.duracion === 'expres'
    ? [...preguntaPorId.values()].filter((q) => !q.id.startsWith('A') && !recorrido.some((r) => r.id === q.id) && !supuestos.includes(q.id) && valor(q.id) === undefined).map((q) => q.id)
    : [];
  const faltan = [...new Set([...faltanIds, ...fuera])].sort();
  const hayMarcas = supuestos.length + faltan.length > 0;

  const contenido = [
    t('manual.seccion.plataforma'), t('manual.seccion.publico'), t('manual.seccion.posicionamiento'), t('manual.seccion.personalidad'),
    t('manual.seccion.prisma'), t('manual.seccion.paleta'), t('manual.seccion.usos'), t('manual.seccion.tipografia'), t('manual.seccion.voz'),
    t('manual.seccion.aplicaciones'), t('manual.seccion.solidez'), t('manual.seccion.pasos'),
    ...(hayMarcas ? [t('manual.seccion.pendientes')] : []),
  ];

  return {
    marca: nombre,
    titulo: t('manual.titulo'),
    fecha: e.fecha,
    eslogan: eslogan?.texto ?? '',
    consultor: e.consultor.trim(),
    ...(e.logo ? { logo: e.logo } : {}),
    ...(e.consultor.trim() ? { preparadoPor: t('manual.preparadoPor', { consultor: e.consultor.trim() }) } : {}),
    ...(hayMarcas ? { nota: t('manual.nota', { supuestos: supuestos.length, pendientes: faltan.length }) } : {}),
    etiquetas: { supuesto: t('manual.marca.supuesto'), pendiente: t('manual.marca.pendiente'), pagina: t('manual.pagina'), contenido: t('manual.contenido'), marca: nombre },
    contenido,
    colores: pr.colores,
    textoSobrePrincipal: pr.colores[pr.textoSobrePrincipal],
    fuentes: { titulos: par.titulos, texto: par.texto, pesoTitulos: pesoTitulo(par.titulos) },
    secciones: {
      plataforma: { titulo: t('manual.seccion.plataforma'), intro: t('manual.intro.plataforma'), lineas: lineasPlataforma },
      publico: { titulo: t('manual.seccion.publico'), intro: t('manual.intro.publico'), lineas: lineasPublico },
      posicionamiento: { titulo: t('manual.seccion.posicionamiento'), intro: t('manual.intro.posicionamiento'), lineas: lineasPosicionamiento },
      personalidad: {
        titulo: t('manual.seccion.personalidad'), intro: t('manual.intro.personalidad'), dimensiones: dims,
        resumenRadar: dims.map((d) => `${d.nombre} ${d.valor}`).join(', '), arquetipos, lineas: lineasPersonalidad,
      },
      prisma: { titulo: t('manual.seccion.prisma'), intro: t('manual.intro.prisma'), emisor: t('diagnostico.emisor'), receptor: t('diagnostico.receptor'), caras },
      paleta: {
        titulo: t('manual.seccion.paleta'), intro: t('manual.intro.paleta'), colores, proporciones, escalas: t('manual.paleta.escalas'),
        paraLetras: t('manual.paleta.paraLetras'), nota: t('color.lab.notaImprenta'),
        etiquetas: { hex: 'HEX', rgb: 'RGB', cmyk: 'CMYK', oklch: 'OKLCH' },
      },
      usos: {
        titulo: t('manual.seccion.usos'), intro: t('manual.intro.usos'), correctos, incorrectos,
        tituloCorrectos: t('manual.usos.correctos'), tituloIncorrectos: t('manual.usos.incorrectos'),
        reglas: lista('manual.usos.reglas').map((r) => r), muestra: t('manual.usos.muestra'),
      },
      tipografia: {
        titulo: t('manual.seccion.tipografia'), intro: t('manual.intro.tipografia'), titulos: par.titulos, texto: par.texto, caracter: par.caracter,
        frase: FRASE_PRUEBA, parrafo: t('tipografia.muestraParrafo'), escala, escalaTitulo: t('tipografia.escala.titulo'),
        escalaNota: a.tipografia.mayor ? t('tipografia.escala.mayor') : t('tipografia.escala.intro'),
        columnas: [t('tipografia.escala.uso'), t('tipografia.escala.pantalla'), t('tipografia.escala.impreso')],
        reglas: [t('tipografia.reglas.dosFamilias'), t('tipografia.reglas.pesos'), t('tipografia.reglas.vestir'), t('tipografia.reglas.licencia'), t('tipografia.reglas.canva')],
        ...(par.razones[0] ? { razon: par.razones[0].texto } : {}),
        etiquetaTitulos: t('tipografia.titulos', { fuente: par.titulos }), etiquetaTexto: t('tipografia.texto', { fuente: par.texto }),
      },
      voz: {
        titulo: t('manual.seccion.voz'), intro: t('manual.intro.voz'),
        trato: t('manual.voz.trato', { trato: t(`voz.trato.${voz.perfil.trato}`), registro: t(`voz.registro.${voz.registro}`) }),
        rasgos: voz.rasgos.map((r) => r.texto), ejes,
        ejemplos: voz.ejemplos.map((x) => ({ situacion: x.situacion, si: x.si, no: x.no })), palabras,
        muestras: [muestra('bio'), muestra('firma')],
        etiquetas: { rasgos: t('voz.rasgosTitulo'), ejes: t('voz.tonoTitulo'), asiSi: t('voz.asiSi'), asiNo: t('voz.asiNo'), ejemplos: t('voz.ejemplosTitulo'), muestras: t('manual.voz.muestras') },
      },
      aplicaciones: { titulo: t('manual.seccion.aplicaciones'), intro: t('manual.intro.aplicaciones'), piezas: e.piezas ?? [], lineas: lineasAplicaciones, sinImagen: t('manual.aplicaciones.sinImagen') },
      solidez: {
        titulo: t('manual.seccion.solidez'), intro: t('kit.solidez.intro'),
        total: t('manual.solidez.total', { cumplidos: s.cumplidos, total: s.total, enCamino: s.enCamino }),
        ideales: s.ideales.map((i) => ({ nombre: i.nombre, estado: i.estado, estadoTexto: t(`kit.solidez.estado.${i.estado}`), razon: i.razon.texto })),
        fuente: t('manual.solidez.fuente'),
      },
      pasos: {
        titulo: t('manual.seccion.pasos'), intro: t('manual.intro.pasos'),
        pasos: a.kit.pasos.map((x) => ({ texto: x.texto, ...(x.enlace ? { url: x.enlace.url, urlTexto: x.enlace.texto } : {}) })),
        indicadoresTitulo: t('kit.indicadores.titulo'), indicadores,
      },
      ...(hayMarcas ? {
        pendientes: {
          titulo: t('manual.seccion.pendientes'), intro: t('manual.intro.pendientes'),
          tituloSupuestos: t('manual.pendientes.supuestos', { nicho: nicho?.nombreCorto ?? t('inicio.sinNicho') }),
          tituloFaltan: t('manual.pendientes.faltan'),
          supuestos: supuestos.map((id) => ({ etiqueta: `${id} · ${titulo(id)}`, texto: recortar(resumenRespuesta(preguntaPorId.get(id)!, ef[id]?.valor), 200), marca: 'supuesto' as const })),
          faltan: faltan.map((id) => ({ texto: `${id} · ${titulo(id)}`, marca: 'pendiente' as const })),
        },
      } : {}),
    },
  };
}

// ───────── Brief de logo en PDF ─────────

export interface EntradaBrief { proyecto: ProyectoGuardado; analisis: Analisis; consultor: string; logo?: string; fecha: string }

export function datosBrief(e: EntradaBrief) {
  const t = (k: string, v: Record<string, string | number> = {}) => traducir(k, v, e.proyecto.tratoInterfaz);
  const b = e.analisis.kit.brief;
  const pr = e.analisis.color.activa;
  const marca = e.proyecto.nombre || t('kit.sinNombre');
  const secciones = Object.fromEntries((['comunicar', 'tipo', 'estilo', 'colores', 'tipografia', 'evitar', 'aplicaciones', 'aviso'] as const)
    .map((k) => [k, t(`kit.logo.secciones.${k}`)])) as Record<'comunicar' | 'tipo' | 'estilo' | 'colores' | 'tipografia' | 'evitar' | 'aplicaciones' | 'aviso', string>;
  return {
    brief: b, titulo: t('kit.logo.tituloDoc', { marca }), secciones, tipo: t(`kit.logo.tipo.${b.tipo}`),
    colores: pr.colores, sobrePrincipal: pr.colores[pr.textoSobrePrincipal],
    consultor: e.consultor.trim(), ...(e.logo ? { logo: e.logo } : {}), marca, pagina: t('manual.pagina'), fecha: e.fecha, urlSic: KIT.registroMarca.url,
  };
}
