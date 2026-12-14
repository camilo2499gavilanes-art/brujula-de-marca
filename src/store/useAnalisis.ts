// Todo lo que se deriva de las respuestas, recalculado en cada cambio (sin recargar la página).
import { useMemo } from 'react';
import { PREGUNTAS } from '../data';
import { respuestasEfectivas } from '../engine/defaults';
import { calcularPersonalidad } from '../engine/personality';
import { detectarContradicciones } from '../engine/contradictions';
import { calcularAvance, preguntasDelRecorrido } from '../engine/recorrido';
import type { ProyectoGuardado } from '../types';

export function analizar(p: ProyectoGuardado) {
  const efectivas = respuestasEfectivas(p, PREGUNTAS);
  const personalidad = calcularPersonalidad(PREGUNTAS, efectivas);
  const contradicciones = detectarContradicciones({ respuestas: efectivas, nicho: p.nicho, principal: personalidad.principal, secundario: personalidad.secundario });
  return { efectivas, personalidad, contradicciones, avance: calcularAvance(p, PREGUNTAS), recorrido: preguntasDelRecorrido(p, PREGUNTAS) };
}

export type Analisis = ReturnType<typeof analizar>;

export function useAnalisis(p: ProyectoGuardado): Analisis {
  return useMemo(() => analizar(p), [p]);
}
