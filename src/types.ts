// Tipos del brief (sección "Modelo de datos"), copiados tal cual.
// Los campos y tipos agregados para la Fase 1 están al final, marcados como AGREGADO.

export type Trato = 'tu' | 'usted' | 'vos';
export type Modo = 'guiado' | 'estudio';
export type Duracion = 'expres' | 'completo';
export type Bloque = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';

export type Dimension =
  | 'sinceridad' | 'emocion' | 'competencia' | 'sofisticacion' | 'rudeza' | 'pasion';

export type Arquetipo =
  | 'inocente' | 'explorador' | 'sabio' | 'heroe' | 'rebelde' | 'mago'
  | 'persona_comun' | 'amante' | 'bufon' | 'cuidador' | 'creador' | 'gobernante';

/** x: -1 cálido … +1 frío · y: -1 suave … +1 firme · croma: 0 grisáceo … 1 vivo */
export interface PuntoMapa { x: number; y: number; croma: number }

export interface Efectos {
  personalidad?: Partial<Record<Dimension, number>>;
  arquetipos?: Partial<Record<Arquetipo, number>>;
  mapa?: Partial<PuntoMapa>;                   // desplazamientos Δx, Δy, Δcroma
  bonusFamilias?: Record<string, number>;      // p. ej. { raiz_tropical: 0.1 }
}

export type TipoPregunta =
  | 'texto' | 'textoLargo' | 'unica' | 'multiple' | 'deslizador'
  | 'tarjetas' | 'color' | 'ranking' | 'pares' | 'imagen';

export interface Opcion { id: string; etiqueta: string; efectos?: Efectos }

export interface PreguntaDef {
  id: string;                                  // 'A1' … 'I1'
  bloque: Bloque;
  expres: boolean;
  tipo: TipoPregunta;
  texto: { tu: string; usted: string };
  ayuda: string;                               // "¿Para qué te pregunto esto?"
  ejemplosPorNicho?: Record<string, string>;
  opciones?: Opcion[];
  deslizadores?: { id: string; izquierda: Opcion; derecha: Opcion }[];
  maxSeleccion?: number;
  porDefectoPorNicho?: Record<string, unknown>; // "supuestos" del modo Exprés
  alimenta: string[];
}

export interface Respuesta {
  preguntaId: string;
  valor: unknown;
  noSeAun?: boolean;                           // "Aún no lo sé"
  supuesto?: boolean;                          // valor por defecto del nicho
  actualizada: string;                         // ISO 8601
}

export type Rol = 'principal' | 'secundario' | 'acento' | 'neutro_oscuro' | 'neutro_claro';

export interface FamiliaPaleta {
  id: string;
  nombre: string;
  punto: PuntoMapa;
  colores: Record<Rol, string>;                // HEX
  textoSobrePrincipal: 'neutro_oscuro' | 'neutro_claro';
  transmite: string[];
  personalidad: Dimension[];
  arquetipos: Arquetipo[];
  nichos: string[];
  tipografia: { titulos: string; texto: string };
  armonia: string;
}

export interface Razon { texto: string; preguntas: string[] }

export interface ParContraste {
  par: [Rol, Rol];
  ratio: number;
  nivel: 'AAA' | 'AA' | 'AA_grande' | 'falla';
}

export interface Propuesta {
  id: string;
  estrategia: 'sector' | 'diferencia' | 'equilibrio' | 'atrevida';
  familiaId: string;
  colores: Record<Rol, string>;
  bloqueados: Partial<Record<Rol, boolean>>;
  tonosTexto: Partial<Record<Rol, string>>;
  proporciones: Record<Rol, number>;           // suman 100
  contraste: ParContraste[];
  alertasDaltonismo: string[];
  razones: Razon[];
}

export interface PerfilVoz {
  trato: Trato;
  ejes: { humor: number; formalidad: number; respeto: number; entusiasmo: number }; // 1 a 7
  rasgos: string[];
  palabrasSi: string[];
  palabrasNo: string[];
}

export interface Proyecto {
  id: string;
  versionEsquema: number;
  nombre: string;
  nicho: string;
  modo: Modo;
  duracion: Duracion;
  tratoInterfaz: 'tu' | 'usted';
  respuestas: Record<string, Respuesta>;
  puntajes?: {
    personalidad: Record<Dimension, number>;  // 0 a 100
    arquetipos: Record<Arquetipo, number>;
    principal: Arquetipo;
    secundario: Arquetipo;
  };
  objetivo?: PuntoMapa;
  propuestas: Propuesta[];
  propuestaElegidaId?: string;
  tipografiaElegida?: { titulos: string; texto: string };
  voz?: PerfilVoz;
  creado: string;
  actualizado: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// AGREGADO en las Fases 1 y 2. No cambia los tipos del brief: solo suma campos opcionales
// y tipos para los archivos de datos. Si cambia la forma de un proyecto guardado,
// sube VERSION_ESQUEMA y agrega una migración en src/store/importar.ts.
// ─────────────────────────────────────────────────────────────────────────────

export const VERSION_ESQUEMA = 1;

/** Campos extra que la Fase 1 guarda en cada proyecto. */
export interface ProyectoExtra {
  /** Ids de contradicciones que el usuario decidió "Mantener". */
  contradiccionesMantenidas?: string[];
  /** Fase 2: punto de la marca movido a mano en el mapa; reemplaza al calculado hasta que se restablezca. */
  objetivoManual?: PuntoMapa;
  /** Fase 2: colores fijados a mano y alternativa elegida en cada propuesta. Se respetan al cambiar respuestas. */
  edicionesColor?: Partial<Record<Estrategia, EdicionPropuesta>>;
  /** Fase 2: textos de la plataforma verbal y de ejemplo que la persona reescribió (clave → texto). */
  textosEditados?: Partial<Record<ClaveTexto, string>>;
  /** Fase 2: índice del eslogan elegido entre los cinco propuestos (0 a 4). */
  esloganElegido?: number;
  /** Fase 3: etiqueta solo para la biblioteca ("Dirección cálida", "Copia importada"). No sale en el kit ni en los PDF. */
  etiqueta?: string;
  /** Fase 3: archivado en la biblioteca (se oculta de la lista principal; no se borra). */
  archivado?: true;
  /** Fase 3: proyecto que el cliente abrió desde un enlace (vive en el navegador del cliente y no sale en la biblioteca). */
  invitacion?: { idOrigen: string; consultor?: string; enviado?: string };
  /** Fase 3: preguntas cuya respuesta llegó del cliente por enlace (se quita la marca si el consultor la cambia). */
  deCliente?: string[];
  /** Fase 3: cuándo envió el cliente las últimas respuestas que se recibieron. */
  clienteRecibido?: string;
}

// ───────── Fase 2: color ─────────

export type Estrategia = Propuesta['estrategia'];

/** Lo que la persona cambió en una propuesta: colores bloqueados (con su valor) y cuántas veces pidió otra opción. */
export interface EdicionPropuesta {
  bloqueados: Partial<Record<Rol, string>>;
  variante: number;
}

/** Por qué un color quedó fijo: lo pidió en F4/A5, era un favorito cercano o lo bloqueó a mano. */
export type OrigenFijo = 'obligatorio' | 'favorito' | 'bloqueado';

export type PasoEscala = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;

/** Propuesta completa que calcula el motor: la del brief más lo que la interfaz y el kit necesitan explicar. */
export interface PropuestaApp extends Propuesta {
  estrategia: Estrategia;
  puntaje: number;
  recomendada: boolean;
  fijos: Partial<Record<Rol, OrigenFijo>>;
  /** Rol de neutro que se usa para el texto sobre el principal, y su nivel de contraste. */
  textoSobrePrincipal: 'neutro_oscuro' | 'neutro_claro';
  escalas: Partial<Record<Rol, Record<PasoEscala, string>>>;
  /** Favoritos de F4 que no se parecían a ningún color de la familia: se ofrecen como acento alternativo. */
  acentosAlternativos: string[];
  /** Razones de cada color (criterio 4: cada color dice de qué respuesta sale). */
  razonesColor: Partial<Record<Rol, Razon[]>>;
  /** Avisos: parecido con la competencia, colores vetados evitados, contraste bajo. */
  avisos: Razon[];
}

// ───────── Fase 2: tipografía y voz ─────────

export type CategoriaFuente = 'serif' | 'sans' | 'redondeada';

export interface FuenteDef {
  /** Nombre tal como lo usa CSS (font-family) y Google Fonts. */
  nombre: string;
  /** Paquete de Fontsource sin el prefijo @fontsource/. */
  paquete: string;
  categoria: CategoriaFuente;
  pesoTitulo: number;
  pesosTexto: number[];
}

/** De dónde sale cada par: la familia de la paleta, la siguiente más cercana o el par de máxima legibilidad. */
export type TipoPar = 'paleta' | 'cercana' | 'legibilidad';

export interface ParTipografico {
  id: string;
  tipo: TipoPar;
  titulos: string;
  texto: string;
  familiaId?: string;
  caracter: string;
  razones: Razon[];
}

export type IdPasoEscala = 'display' | 'h1' | 'h2' | 'h3' | 'h4' | 'cuerpo';
export interface PasoTipografico { id: IdPasoEscala; px: number; pt: number }

export type RegistroVoz = 'formal' | 'neutro' | 'casual';

/** Prompts del brief de logo, editables: herramienta y idioma. */
export type ClavePrompt = `prompt_${'ideogram' | 'recraft' | 'midjourney'}_${'es' | 'en'}`;

export type ClaveTexto =
  | ClavePrompt
  | 'proposito' | 'mision' | 'promesa' | 'posicionamiento' | 'unicidad' | 'pitch'
  | 'eslogan0' | 'eslogan1' | 'eslogan2' | 'eslogan3' | 'eslogan4'
  | 'bio' | 'whatsapp' | 'queja' | 'lanzamiento' | 'firma';

/**
 * Un texto de marca: el que se muestra (editado o sugerido), la versión de plantilla, sus razones
 * y las preguntas que faltan para completarlo.
 */
export interface TextoMarca { clave: ClaveTexto; texto: string; sugerido: string; editado: boolean; razones: Razon[]; faltan: string[] }

export interface RasgoVoz { id: string; texto: string; razones: Razon[] }
export interface EjemploVoz { eje: keyof PerfilVoz['ejes']; situacion: string; si: string; no: string; razones: Razon[] }

export interface VozApp {
  perfil: PerfilVoz;
  registro: RegistroVoz;
  rasgos: RasgoVoz[];
  ejemplos: EjemploVoz[];
  plataforma: TextoMarca[];
  esloganes: TextoMarca[];
  muestras: TextoMarca[];
  /** El saludo que la persona escribió en G3, tal cual. */
  saludoPropio?: string;
  razonesPerfil: Razon[];
}

// ───────── Fase 2: kit ─────────

/** Estado de cada ideal de Wheeler en el índice de solidez. */
export type EstadoIdeal = 'cumplido' | 'en_camino' | 'pendiente';
export type IdIdeal =
  | 'vision' | 'significado' | 'autenticidad' | 'diferenciacion' | 'durabilidad'
  | 'coherencia' | 'flexibilidad' | 'compromiso' | 'valor';

/** Una condición de un ideal. `ruta` lleva a la pantalla donde se resuelve si no sale de una pregunta (p. ej. "color"). */
export interface ParteIdeal { id: string; etiqueta: string; hecha: boolean; preguntas: string[]; ruta?: string }

export interface IdealSolidez {
  id: IdIdeal;
  nombre: string;
  idea: string;
  estado: EstadoIdeal;
  partes: ParteIdeal[];
  razon: Razon;
}

export interface IndiceSolidez { ideales: IdealSolidez[]; cumplidos: number; enCamino: number; total: number }

/** Un próximo paso del kit. `ruta` lleva a una pantalla de la app (p. ej. "diagnostico"). */
export interface PasoKit {
  id: string;
  texto: string;
  hecho: boolean;
  preguntas: string[];
  enlace?: { texto: string; url: string };
  ruta?: string;
}

export interface IndicadorKit { id: string; senal: string; indicador: string }

export type TipoLogo = 'simbolo' | 'monograma' | 'logotipo';

export interface BriefLogo {
  marca: string;
  comunicar: string[];
  tipo: TipoLogo;
  razonesTipo: Razon[];
  estilo: string[];
  colores: { rol: Rol; nombre: string; hex: string }[];
  tipografia: { titulos: string; texto: string };
  evitar: string[];
  aplicaciones: string[];
  aviso: string;
  /** Todo el brief en texto plano, para copiar. */
  texto: string;
}

export type IdiomaPrompt = 'es' | 'en';
export interface PromptLogo { herramienta: string; nombre: string; idioma: IdiomaPrompt; texto: string }

/** Archivos de tokens de diseño: nombre de archivo y contenido. */
export interface ArchivoTokens { id: 'css' | 'tailwind4' | 'tailwind3' | 'dtcg' | 'canva'; archivo: string; tipo: string; contenido: string }

export interface ObjetivoColor {
  punto: PuntoMapa;
  calculado: PuntoMapa;
  manual: boolean;
  pesos: { E: number; P: number; A: number; N: number };
  razones: Razon[];
}
export type ProyectoGuardado = Proyecto & ProyectoExtra;

/** Variantes de interfaz dentro de un mismo tipo de pregunta. */
export type VariantePregunta =
  | 'nombre' | 'nicho' | 'activos' | 'valores' | 'cliente' | 'competidores'
  | 'sector' | 'unicidad' | 'lista' | 'siNo' | 'arquetipo' | 'emociones'
  | 'marca' | 'raices' | 'vocabulario';

/** PreguntaDef con los campos opcionales que usa la interfaz. */
export interface PreguntaApp extends PreguntaDef {
  variante?: VariantePregunta;
  minSeleccion?: number;
  /** Ejemplo cuando el nicho no tiene uno propio. */
  ejemploGeneral?: string;
  /** Texto corto que se muestra en listas y explicaciones ("Propósito", "Escalas de personalidad"). */
  titulo: string;
  /** Opciones extra (p. ej. casillas de A5 o chips de F5). */
  casillas?: Opcion[];
  /** E3 con "NUNCA": factor que resta el efecto de las palabras que no son la marca. */
  factorNo?: number;
  /** Cómo se nombra una opción en las explicaciones, p. ej. "el valor {opcion}". */
  plantillaAporte?: string;
}

export type Motivacion = 'independencia' | 'riesgo_maestria' | 'pertenencia' | 'estabilidad';

export interface ArquetipoDef {
  id: Arquetipo;
  nombre: string;
  /** Explicación en lenguaje cotidiano, sin jerga. */
  enPalabrasSimples: string;
  motivacion: Motivacion;
  frase: string;
  punto: PuntoMapa;
}

export interface EmocionDef { id: string; etiqueta: string; punto: PuntoMapa }

export interface DimensionDef {
  id: Dimension;
  nombre: string;
  descripcion: string;
  opcional?: boolean;
  nota?: string;
}

export interface NichoDef {
  id: string;
  nombre: string;
  nombreCorto: string;
  valora: string;
  codigos: string;
  comoDestacar: string;
  familiasAfines: string[];
  puntosContacto: string;
  errores: string;
  familiasAfinesTexto: string;
  colombia?: string;
  /** El mismo texto conjugado en usted. */
  colombiaUsted?: string;
  fuentes?: { texto: string; url: string }[];
  indicadores: string;
}

export interface ColorConNombre { nombre: string; hex: string }

export interface MarcoConocimiento {
  id: string;
  nombre: string;
  idea: string;
  usoEnLaApp: string;
  fuente: string;
}

/** Forma de los valores que guarda cada variante de pregunta. */
export interface ValorNombre { texto: string; sinNombre: boolean }
export interface ValorNicho { nicho: string; frase: string }
export interface ValorActivos { colores: string[]; miniatura?: string; conservar: string[] }
export type ValorValores = Record<string, string>;
export interface ValorCliente { rangos: string[]; texto: string }
export interface ValorCompetidores { competidores: { nombre: string; bien: string; mal: string }[] }
export interface ValorSector { colores: string[]; miniaturas?: string[] }
export interface ValorUnicidad { categoria: string; diferencia: string; pruebas: Record<string, boolean> }
export interface ValorSiNo { si: string[]; no: string[] }
export interface ValorArquetipo { principal?: string; secundario?: string }
export interface ValorColoresMarca { encanta: string[]; obligatorio?: string; vetados: string[] }
export interface ValorRaices { texto: string; chips: string[] }
export type ValorDeslizadores = Record<string, number>;
export type ValorPares = Record<string, 'izquierda' | 'derecha'>;
