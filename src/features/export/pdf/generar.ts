// Generación de los PDF con @react-pdf/renderer. Este módulo se carga solo al exportar (import dinámico),
// así la librería no pesa en el resto de la app. Las fuentes de marca van en WOFF; si una no se puede descargar
// (p. ej. sin conexión y nunca vista), ese texto sale en Helvetica y se avisa.
import { createElement } from 'react';
import { Font, pdf } from '@react-pdf/renderer';
import { fuentePorNombre } from '../../../data';
import { pesoTitulo } from '../../../engine/typography';
import type { DatosManual } from '../manual';
import { BoardPdf } from './BoardPdf';
import { BriefPdf, type DatosBriefPdf } from './BriefPdf';
import { HELVETICA, type FuentesPdf } from './comunes';
import { ManualPdf } from './ManualPdf';
import { limpiarTodo } from './texto';

// Sin guiones de corte: en español partirían mal las palabras.
Font.registerHyphenationCallback((palabra) => [palabra]);

/** De dónde salen los archivos de cada fuente y cómo comprobar que se pueden leer. */
export interface OrigenFuentes {
  archivo: (nombre: string, peso: number) => string | undefined;
  comprobar: (src: string) => Promise<boolean>;
}

const registradas = new Map<string, number[]>();

/** Registra una familia con los pesos que existen. Devuelve los pesos o null si algún archivo falla. */
async function registrar(nombre: string, origen: OrigenFuentes): Promise<number[] | null> {
  const ya = registradas.get(nombre);
  if (ya) return ya;
  const def = fuentePorNombre.get(nombre);
  if (!def) return null;
  const pesos = [...new Set([def.pesoTitulo, ...def.pesosTexto])].sort((a, b) => a - b);
  const archivos = pesos.map((p) => ({ peso: p, src: origen.archivo(nombre, p) }));
  if (archivos.some((x) => !x.src)) return null;
  const ok = await Promise.all(archivos.map((x) => origen.comprobar(x.src!).catch(() => false)));
  if (!ok.every(Boolean)) return null;
  Font.register({ family: nombre, fonts: archivos.map((x) => ({ src: x.src!, fontWeight: x.peso })) });
  registradas.set(nombre, pesos);
  return pesos;
}

/** Prepara el par tipográfico para react-pdf. `respaldo` dice si alguna fuente quedó en Helvetica. */
export async function prepararFuentes(par: { titulos: string; texto: string }, origen: OrigenFuentes): Promise<{ fuentes: FuentesPdf; respaldo: boolean }> {
  const [pt, px] = await Promise.all([registrar(par.titulos, origen), registrar(par.texto, origen)]);
  const negrita = px ? (px.includes(700) ? 700 : px.includes(600) ? 600 : Math.max(...px)) : HELVETICA.pesoNegrita;
  return {
    fuentes: {
      titulos: pt ? par.titulos : HELVETICA.titulos,
      texto: px ? par.texto : HELVETICA.texto,
      pesoTitulos: pt ? pesoTitulo(par.titulos) : HELVETICA.pesoTitulos,
      pesoNegrita: negrita,
    },
    respaldo: !pt || !px,
  };
}

export const documentoManual = (datos: DatosManual, fuentes: FuentesPdf) => createElement(ManualPdf, { datos: limpiarTodo(datos), fuentes });
export const documentoBrief = (datos: DatosBriefPdf, fuentes: FuentesPdf) => createElement(BriefPdf, { datos: limpiarTodo(datos), fuentes });
export const documentoBoard = (imagen: string, titulo: string, autor: string) => createElement(BoardPdf, { imagen, titulo: limpiarTodo(titulo), autor: limpiarTodo(autor) });

// react-pdf tipa pdf() con DocumentProps; los componentes devuelven un <Document>.
type Doc = Parameters<typeof pdf>[0];
export const pdfManual = (datos: DatosManual, fuentes: FuentesPdf) => pdf(documentoManual(datos, fuentes) as Doc).toBlob();
export const pdfBrief = (datos: DatosBriefPdf, fuentes: FuentesPdf) => pdf(documentoBrief(datos, fuentes) as Doc).toBlob();
export const pdfBoard = (imagen: string, titulo: string, autor: string) => pdf(documentoBoard(imagen, titulo, autor) as Doc).toBlob();
