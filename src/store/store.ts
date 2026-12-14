// Estado de la app: proyectos y ajustes, persistidos en localStorage en cada cambio.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { VERSION_ESQUEMA, type ClaveTexto, type Duracion, type Estrategia, type Modo, type ProyectoGuardado, type PuntoMapa, type Rol } from '../types';
import { almacenamientoSeguro } from './almacenamiento';

export type Tema = 'sistema' | 'claro' | 'oscuro';
export interface Ajustes {
  tratoPorDefecto: 'tu' | 'usted';
  tema: Tema;
  mostrarPasion: boolean;
  consultor: string;
  /** Logo del consultor para el pie de los PDF y del board: PNG en data URL, reducido al cargarlo. */
  logoConsultor?: string;
}

export interface DatosNuevoProyecto {
  nombre: string;
  sinNombre: boolean;
  nicho: string;
  etapa?: string;
  modo: Modo;
  duracion: Duracion;
  tratoInterfaz: 'tu' | 'usted';
}

interface EstadoApp {
  proyectos: Record<string, ProyectoGuardado>;
  ajustes: Ajustes;
  crearProyecto: (datos: DatosNuevoProyecto) => string;
  configurarProyecto: (id: string, datos: DatosNuevoProyecto) => void;
  actualizarProyecto: (id: string, cambios: Partial<ProyectoGuardado>) => void;
  responder: (id: string, preguntaId: string, valor: unknown) => void;
  marcarNoSe: (id: string, preguntaId: string, noSe: boolean) => void;
  eliminarProyecto: (id: string) => void;
  importarProyecto: (p: ProyectoGuardado, nombreCopia: (n: string) => string) => string;
  mantenerContradiccion: (id: string, contradiccionId: string, mantener: boolean) => void;
  cambiarAjustes: (cambios: Partial<Ajustes>) => void;
  /** Mueve la marca en el mapa de color; sin punto vuelve al calculado. */
  moverObjetivo: (id: string, punto?: PuntoMapa) => void;
  /** Fija (bloquea) un color de una propuesta con su valor; con null lo libera. */
  fijarColor: (id: string, estrategia: Estrategia, rol: Rol, hex: string | null) => void;
  /** Pasa a la siguiente familia candidata de esa estrategia, conservando los colores fijados. */
  otraOpcion: (id: string, estrategia: Estrategia) => void;
  elegirPropuesta: (id: string, estrategia: Estrategia) => void;
  /** Elige el par tipográfico; con null vuelve al primero de la lista. */
  elegirTipografia: (id: string, par: { titulos: string; texto: string } | null) => void;
  /** Reescribe un texto de marca; con null vuelve al texto sugerido. */
  editarTexto: (id: string, clave: ClaveTexto, texto: string | null) => void;
  elegirEslogan: (id: string, indice: number) => void;
}

export function nuevoId(): string {
  try { if (crypto?.randomUUID) return crypto.randomUUID(); } catch { /* contexto no seguro: se usa el respaldo */ }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const ahora = () => new Date().toISOString();

/** Respuestas de A1, A2 y A3 que salen de la pantalla de configuración. */
function respuestasDeConfiguracion(p: ProyectoGuardado, d: DatosNuevoProyecto): ProyectoGuardado['respuestas'] {
  const t = ahora();
  const r = { ...p.respuestas };
  r.A1 = { preguntaId: 'A1', valor: { texto: d.sinNombre ? '' : d.nombre.trim(), sinNombre: d.sinNombre }, actualizada: t };
  const fraseAnterior = (p.respuestas.A2?.valor as { frase?: string } | undefined)?.frase ?? '';
  r.A2 = { preguntaId: 'A2', valor: { nicho: d.nicho, frase: fraseAnterior }, actualizada: t };
  if (d.etapa) r.A3 = { preguntaId: 'A3', valor: d.etapa, actualizada: t };
  return r;
}

export const useApp = create<EstadoApp>()(
  persist(
    (set, get) => ({
      proyectos: {},
      ajustes: { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: '' },

      crearProyecto: (d) => {
        const id = nuevoId();
        const t = ahora();
        const base: ProyectoGuardado = {
          id, versionEsquema: VERSION_ESQUEMA, nombre: d.sinNombre ? '' : d.nombre.trim(), nicho: d.nicho,
          modo: d.modo, duracion: d.duracion, tratoInterfaz: d.tratoInterfaz,
          respuestas: {}, propuestas: [], contradiccionesMantenidas: [], creado: t, actualizado: t,
        };
        base.respuestas = respuestasDeConfiguracion(base, d);
        set((s) => ({ proyectos: { ...s.proyectos, [id]: base } }));
        return id;
      },

      configurarProyecto: (id, d) => {
        const p = get().proyectos[id];
        if (!p) return;
        get().actualizarProyecto(id, {
          nombre: d.sinNombre ? '' : d.nombre.trim(), nicho: d.nicho, modo: d.modo, duracion: d.duracion, tratoInterfaz: d.tratoInterfaz,
          respuestas: respuestasDeConfiguracion(p, d),
        });
      },

      actualizarProyecto: (id, cambios) => set((s) => {
        const p = s.proyectos[id];
        if (!p) return s;
        return { proyectos: { ...s.proyectos, [id]: { ...p, ...cambios, actualizado: ahora() } } };
      }),

      responder: (id, preguntaId, valor) => {
        const p = get().proyectos[id];
        if (!p) return;
        const cambios: Partial<ProyectoGuardado> = {
          respuestas: { ...p.respuestas, [preguntaId]: { preguntaId, valor, actualizada: ahora() } },
        };
        // A1 y A2 también viven como datos del proyecto (nombre y nicho).
        if (preguntaId === 'A1') { const v = valor as { texto?: string; sinNombre?: boolean }; cambios.nombre = v.sinNombre ? '' : (v.texto ?? '').trim(); }
        if (preguntaId === 'A2') { const v = valor as { nicho?: string }; if (v.nicho) cambios.nicho = v.nicho; }
        get().actualizarProyecto(id, cambios);
      },

      marcarNoSe: (id, preguntaId, noSe) => {
        const p = get().proyectos[id];
        if (!p) return;
        const previa = p.respuestas[preguntaId];
        const respuesta = noSe
          ? { preguntaId, valor: previa?.valor ?? null, noSeAun: true, actualizada: ahora() }
          : { preguntaId, valor: previa?.valor ?? null, actualizada: ahora() };
        get().actualizarProyecto(id, { respuestas: { ...p.respuestas, [preguntaId]: respuesta } });
      },

      eliminarProyecto: (id) => set((s) => {
        const resto = { ...s.proyectos };
        delete resto[id];
        return { proyectos: resto };
      }),

      importarProyecto: (p, nombreCopia) => {
        const existe = !!get().proyectos[p.id];
        const proyecto = existe ? { ...p, id: nuevoId(), nombre: nombreCopia(p.nombre) } : p;
        set((s) => ({ proyectos: { ...s.proyectos, [proyecto.id]: proyecto } }));
        return proyecto.id;
      },

      mantenerContradiccion: (id, cid, mantener) => {
        const p = get().proyectos[id];
        if (!p) return;
        const actuales = new Set(p.contradiccionesMantenidas ?? []);
        if (mantener) actuales.add(cid); else actuales.delete(cid);
        get().actualizarProyecto(id, { contradiccionesMantenidas: [...actuales] });
      },

      cambiarAjustes: (cambios) => set((s) => ({ ajustes: { ...s.ajustes, ...cambios } })),

      moverObjetivo: (id, punto) => {
        if (!get().proyectos[id]) return;
        get().actualizarProyecto(id, { objetivoManual: punto ? { ...punto } : undefined });
      },

      fijarColor: (id, estrategia, rol, hex) => {
        const p = get().proyectos[id];
        if (!p) return;
        const edicion = p.edicionesColor?.[estrategia] ?? { bloqueados: {}, variante: 0 };
        const bloqueados = { ...edicion.bloqueados };
        if (hex) bloqueados[rol] = hex.toUpperCase(); else delete bloqueados[rol];
        get().actualizarProyecto(id, { edicionesColor: { ...p.edicionesColor, [estrategia]: { ...edicion, bloqueados } } });
      },

      otraOpcion: (id, estrategia) => {
        const p = get().proyectos[id];
        if (!p) return;
        const edicion = p.edicionesColor?.[estrategia] ?? { bloqueados: {}, variante: 0 };
        get().actualizarProyecto(id, { edicionesColor: { ...p.edicionesColor, [estrategia]: { ...edicion, variante: edicion.variante + 1 } } });
      },

      elegirPropuesta: (id, estrategia) => {
        if (!get().proyectos[id]) return;
        get().actualizarProyecto(id, { propuestaElegidaId: estrategia });
      },

      elegirTipografia: (id, par) => {
        if (!get().proyectos[id]) return;
        get().actualizarProyecto(id, { tipografiaElegida: par ? { titulos: par.titulos, texto: par.texto } : undefined });
      },

      editarTexto: (id, clave, texto) => {
        const p = get().proyectos[id];
        if (!p) return;
        const textosEditados = { ...p.textosEditados };
        if (texto === null) delete textosEditados[clave]; else textosEditados[clave] = texto;
        get().actualizarProyecto(id, { textosEditados });
      },

      elegirEslogan: (id, indice) => {
        if (!get().proyectos[id]) return;
        get().actualizarProyecto(id, { esloganElegido: Math.max(0, Math.min(4, Math.floor(indice))) });
      },
    }),
    {
      name: 'brujula-de-marca',
      version: 1,
      storage: createJSONStorage(() => almacenamientoSeguro),
      partialize: (s) => ({ proyectos: s.proyectos, ajustes: s.ajustes }),
    },
  ),
);
