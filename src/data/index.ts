// Acceso tipado a los JSON de src/data. Las pruebas de tests/datos.test.ts verifican que cumplen los tipos.
import type {
  ArquetipoDef, ColorConNombre, DimensionDef, EmocionDef, FamiliaPaleta, FuenteDef, IdIdeal, MarcoConocimiento, NichoDef, PreguntaApp,
} from '../types';
import preguntas from './questions.json';
import nichos from './niches.json';
import paletas from './palettes.json';
import emociones from './emotions.json';
import arquetipos from './archetypes.json';
import dimensiones from './dimensions.json';
import nombresColor from './colorNames.json';
import conocimiento from './knowledge/marcos.json';
import fuentes from './fonts.json';
import kit from './kit.json';
import calibracion from './calibracion.json';
import ia from './ia.json';

export const PREGUNTAS = preguntas as unknown as PreguntaApp[];
export const NICHOS = nichos as unknown as NichoDef[];
export const PALETAS = paletas as unknown as FamiliaPaleta[];
export const EMOCIONES = emociones as unknown as EmocionDef[];
export const ARQUETIPOS_DEF = arquetipos as unknown as ArquetipoDef[];
export const DIMENSIONES_DEF = dimensiones as unknown as DimensionDef[];
export const NOMBRES_COLOR = nombresColor as unknown as ColorConNombre[];
export const MARCOS = conocimiento as unknown as {
  marcos: MarcoConocimiento[];
  principios: { titulo: string; texto: string; fuentes: { texto: string; url: string }[] }[];
};

export const FUENTES = fuentes.fuentes as FuenteDef[];
export const CARACTER_FAMILIA = fuentes.caracterPorFamilia as Record<string, string>;
export const PAR_LEGIBILIDAD = fuentes.legibilidad;

export const KIT = kit;
export const CALIBRACION = calibracion;
export const IA = ia;
export const IDEALES = kit.ideales as { id: IdIdeal; nombre: string; idea: string }[];

export const preguntaPorId = new Map(PREGUNTAS.map((p) => [p.id, p]));
export const nichoPorId = new Map(NICHOS.map((n) => [n.id, n]));
export const paletaPorId = new Map(PALETAS.map((f) => [f.id, f]));
export const arquetipoPorId = new Map(ARQUETIPOS_DEF.map((a) => [a.id, a]));
export const emocionPorId = new Map(EMOCIONES.map((e) => [e.id, e]));
export const fuentePorNombre = new Map(FUENTES.map((f) => [f.nombre, f]));
