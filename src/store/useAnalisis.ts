// Todo lo que se deriva de las respuestas, recalculado en cada cambio (sin recargar la página).
import { useMemo } from 'react';
import { PREGUNTAS } from '../data';
import { respuestasEfectivas } from '../engine/defaults';
import { calcularPersonalidad } from '../engine/personality';
import { detectarContradicciones } from '../engine/contradictions';
import { calcularAvance, preguntasDelRecorrido } from '../engine/recorrido';
import { calcularObjetivo } from '../engine/colorTarget';
import { generarPropuestas, propuestaActiva } from '../engine/palette';
import { escalaTipografica, parActivo, proponerPares, publicoMayor } from '../engine/typography';
import { generarVoz } from '../engine/voice';
import type { ProyectoGuardado } from '../types';

export function analizar(p: ProyectoGuardado) {
  const efectivas = respuestasEfectivas(p, PREGUNTAS);
  const personalidad = calcularPersonalidad(PREGUNTAS, efectivas);
  const contradicciones = detectarContradicciones({ respuestas: efectivas, nicho: p.nicho, principal: personalidad.principal, secundario: personalidad.secundario });
  const trato = p.tratoInterfaz;
  const objetivo = calcularObjetivo({ respuestas: efectivas, nicho: p.nicho, principal: personalidad.principal, secundario: personalidad.secundario, manual: p.objetivoManual, trato });
  const propuestas = generarPropuestas({ respuestas: efectivas, nicho: p.nicho, objetivo, ediciones: p.edicionesColor, trato });
  const activa = propuestaActiva(propuestas, p.propuestaElegidaId);
  const pares = proponerPares({ propuestas, activa, objetivo: objetivo.punto, respuestas: efectivas, trato });
  const mayor = publicoMayor(efectivas);
  const voz = generarVoz({
    respuestas: efectivas, nombre: p.nombre, nicho: p.nicho, personalidad, tratoUI: trato,
    editados: p.textosEditados, esloganElegido: p.esloganElegido,
  });
  return {
    efectivas, personalidad, contradicciones, avance: calcularAvance(p, PREGUNTAS), recorrido: preguntasDelRecorrido(p, PREGUNTAS),
    color: { objetivo, propuestas, activa },
    tipografia: { pares, activo: parActivo(pares, p.tipografiaElegida, trato), escala: escalaTipografica(mayor), mayor },
    voz,
  };
}

export type Analisis = ReturnType<typeof analizar>;

export function useAnalisis(p: ProyectoGuardado): Analisis {
  return useMemo(() => analizar(p), [p]);
}
