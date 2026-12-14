// Qué preguntas tiene el recorrido, cuándo una pregunta está respondida y qué validaciones bloquean el avance.
import type { Bloque, PreguntaApp, Proyecto, Respuesta } from '../types';

export const BLOQUES: Bloque[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

type ProyectoBase = Pick<Proyecto, 'duracion' | 'respuestas'>;

const texto = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
const arreglo = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Valor de una respuesta, o undefined si no hay respuesta o es "Aún no lo sé". */
export function valorDe(respuestas: Record<string, Respuesta>, id: string): unknown {
  const r = respuestas[id];
  return r && !r.noSeAun ? r.valor : undefined;
}

/**
 * Preguntas del recorrido. Exprés: las 20 ★, más A5 si la marca se renueva (A3 la activa).
 * Completo: las 41, salvo A5 cuando la marca todavía es una idea.
 */
export function preguntasDelRecorrido(proyecto: ProyectoBase, preguntas: PreguntaApp[]): PreguntaApp[] {
  const etapa = valorDe(proyecto.respuestas, 'A3');
  return preguntas.filter((p) => {
    if (p.id === 'A5') return proyecto.duracion === 'expres' ? etapa === 'renovar' : etapa !== 'idea';
    return proyecto.duracion === 'completo' || p.expres;
  });
}

/** ¿El valor guardado cuenta como respuesta? */
export function tieneValor(p: PreguntaApp, valor: unknown): boolean {
  if (valor === undefined || valor === null) return false;
  const o = objeto(valor);
  switch (p.variante) {
    case 'nombre': return o.sinNombre === true || texto(o.texto);
    case 'nicho': return texto(o.nicho);
    case 'activos': return arreglo(o.colores).length > 0 || arreglo(o.conservar).length > 0 || texto(o.miniatura);
    case 'valores': return Object.keys(o).length > 0;
    case 'cliente': return arreglo(o.rangos).length > 0 || texto(o.texto);
    case 'competidores': return arreglo(o.competidores).some((c) => texto(objeto(c).nombre));
    case 'sector': return arreglo(o.colores).length > 0 || arreglo(o.miniaturas).length > 0;
    case 'unicidad': return texto(o.categoria) || texto(o.diferencia);
    case 'lista': return arreglo(valor).some(texto);
    case 'siNo': case 'vocabulario': return arreglo(o.si).length > 0 || arreglo(o.no).length > 0;
    case 'arquetipo': return texto(o.principal);
    case 'emociones': return arreglo(valor).length > 0;
    case 'marca': return arreglo(o.encanta).length > 0 || texto(o.obligatorio) || arreglo(o.vetados).length > 0;
    case 'raices': return texto(o.texto) || arreglo(o.chips).length > 0;
    default: break;
  }
  switch (p.tipo) {
    case 'texto': case 'textoLargo': case 'unica': return texto(valor);
    case 'multiple': return Array.isArray(valor); // una lista vacía guardada a propósito significa "ninguna"
    case 'ranking': return arreglo(valor).length > 0;
    case 'deslizador': case 'pares': return Object.keys(o).length > 0;
    default: return false;
  }
}

/** Respondida = tiene valor o el usuario marcó "Aún no lo sé". */
export function estaRespondida(p: PreguntaApp, r: Respuesta | undefined): boolean {
  return !!r && (r.noSeAun === true || tieneValor(p, r.valor));
}

export interface Avance {
  respondidas: number;
  total: number;
  porBloque: Record<Bloque, { respondidas: number; total: number }>;
}

export function calcularAvance(proyecto: ProyectoBase, preguntas: PreguntaApp[]): Avance {
  const recorrido = preguntasDelRecorrido(proyecto, preguntas);
  const porBloque = Object.fromEntries(BLOQUES.map((b) => [b, { respondidas: 0, total: 0 }])) as Avance['porBloque'];
  let respondidas = 0;
  for (const p of recorrido) {
    porBloque[p.bloque].total += 1;
    if (estaRespondida(p, proyecto.respuestas[p.id])) { porBloque[p.bloque].respondidas += 1; respondidas += 1; }
  }
  return { respondidas, total: recorrido.length, porBloque };
}

export interface Validacion {
  tipo: 'error' | 'aviso';
  clave: string;
  datos?: Record<string, string | number>;
}

/** Validaciones de una respuesta. Un "error" impide avanzar; un "aviso" solo orienta. */
export function validarRespuesta(p: PreguntaApp, valor: unknown): Validacion[] {
  const v: Validacion[] = [];
  const o = objeto(valor);
  if (p.variante === 'valores') {
    const elegidos = Object.keys(o);
    const min = p.minSeleccion ?? 0;
    if (elegidos.length > 0 && elegidos.length < min) v.push({ tipo: 'error', clave: 'validacion.valoresMinimo', datos: { minimo: min } });
    for (const id of elegidos) {
      if (!texto(o[id])) {
        const etiqueta = p.opciones?.find((x) => x.id === id)?.etiqueta ?? id;
        v.push({ tipo: 'error', clave: 'validacion.valorSinFrase', datos: { valor: etiqueta, id } });
      }
    }
  }
  if (p.variante === 'siNo') {
    const si = arreglo(o.si).length, no = arreglo(o.no).length, meta = p.maxSeleccion ?? 3;
    if ((si > 0 || no > 0) && (si < meta || no < meta)) v.push({ tipo: 'aviso', clave: 'validacion.palabrasIncompletas', datos: { meta } });
  }
  if (p.variante === 'arquetipo' && texto(o.principal) && !texto(o.secundario)) v.push({ tipo: 'aviso', clave: 'validacion.faltaSecundaria' });
  return v;
}
