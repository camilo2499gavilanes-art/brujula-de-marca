// Estado de la app: proyectos y ajustes, persistidos en cada cambio (IndexedDB, con localStorage de respaldo).
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { VERSION_ESQUEMA, type ClaveTexto, type Duracion, type Estrategia, type Modo, type ProyectoGuardado, type PuntoMapa, type Rol } from '../types';
import { almacenamientoSeguro } from './almacenamiento';
import { limpiarEtiqueta } from './importar';
import { mezclarRespuestas, type Devolucion, type Invitacion, type ModoMezcla, type ResumenMezcla } from '../features/cliente/enlace';
import { SIN_CALIBRAR, conValor, limpiarCalibracion, type Calibracion } from '../engine/calibracion';

export type Tema = 'sistema' | 'claro' | 'oscuro';
export interface Ajustes {
  tratoPorDefecto: 'tu' | 'usted';
  tema: Tema;
  mostrarPasion: boolean;
  consultor: string;
  /** Logo del consultor para el pie de los PDF y del board: PNG en data URL, reducido al cargarlo. */
  logoConsultor?: string;
  /** Fecha del último respaldo completo descargado (ISO). */
  ultimoRespaldo?: string;
  /** IA opcional (Fase 3). La clave NO va aquí: vive aparte en este navegador (features/ia/clave.ts). */
  ia?: AjustesIA;
}

export interface AjustesIA {
  activa: boolean;
  /** Con la clave propia de Anthropic o copiando el pedido y pegando la respuesta. */
  modo: 'clave' | 'copiar';
  modelo: 'opus' | 'haiku';
  /** Fecha en que la persona leyó el aviso de privacidad (ISO). */
  avisoAceptado?: string;
}

export const IA_INICIAL: AjustesIA = { activa: false, modo: 'clave', modelo: 'opus' };
/** Los ajustes guardados antes del bloque 4 no traen `ia`: se completan con los valores iniciales (apagada). */
export const iaDe = (a: Pick<Ajustes, 'ia'>): AjustesIA => ({ ...IA_INICIAL, ...a.ia });

/** Qué pasó al restaurar un respaldo. */
export interface ResumenRestauracion { agregados: number; actualizados: number; sinCambios: number; ajustesRestaurados: boolean; calibracionRestaurada?: boolean }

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
  /** Calibración global de los motores: solo los valores que difieren del inicial. */
  calibracion: Calibracion;
  /** Cambia un valor calibrable; con null (o el valor inicial) vuelve al inicial. */
  calibrar: (clave: string, valor: number | null) => void;
  /** Reemplaza toda la calibración (importar o volver todo a los valores iniciales). Devuelve cuántos valores descartó. */
  reemplazarCalibracion: (datos: unknown) => number;
  crearProyecto: (datos: DatosNuevoProyecto) => string;
  configurarProyecto: (id: string, datos: DatosNuevoProyecto) => void;
  actualizarProyecto: (id: string, cambios: Partial<ProyectoGuardado>) => void;
  responder: (id: string, preguntaId: string, valor: unknown) => void;
  marcarNoSe: (id: string, preguntaId: string, noSe: boolean) => void;
  eliminarProyecto: (id: string) => void;
  /** Agrega un proyecto importado. Si ya existe, entra como copia con esa etiqueta (el nombre de la marca no cambia). */
  importarProyecto: (p: ProyectoGuardado, etiquetaCopia: string) => string;
  /** Copia completa con un id nuevo y una etiqueta; devuelve el id o null si no existe. */
  duplicarProyecto: (id: string, etiqueta: string) => string | null;
  etiquetarProyecto: (id: string, etiqueta: string) => void;
  archivarProyecto: (id: string, archivado: boolean) => void;
  /** Agrega lo que falta, actualiza solo con versiones más nuevas y nunca borra. Los ajustes entran si los actuales están vacíos. */
  restaurarRespaldo: (proyectos: ProyectoGuardado[], ajustes?: Partial<Ajustes>, calibracion?: Calibracion) => ResumenRestauracion;
  marcarRespaldo: (fecha?: Date) => void;
  /** Abre (o retoma) en el navegador del cliente el proyecto de una invitación. */
  crearProyectoCliente: (inv: Invitacion) => string;
  marcarEnviado: (id: string, fecha?: Date) => void;
  /** Mezcla en el proyecto las respuestas que devolvió el cliente; null si el proyecto no existe. */
  recibirRespuestas: (id: string, dev: Devolucion, modo: ModoMezcla) => ResumenMezcla | null;
  /** Crea el proyecto (con el mismo id) cuando las respuestas llegan a un navegador que no lo tiene. */
  crearDesdeRespuestas: (dev: Devolucion) => string;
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

/** Si el consultor cambia una respuesta que vino del cliente, deja de estar marcada como del cliente. */
function sinMarcaDeCliente(p: ProyectoGuardado, preguntaId: string): Partial<ProyectoGuardado> {
  return p.deCliente?.includes(preguntaId) ? { deCliente: p.deCliente.filter((x) => x !== preguntaId) } : {};
}

let lecturaTerminada = false;

export const useApp = create<EstadoApp>()(
  persist(
    (set, get) => ({
      proyectos: {},
      ajustes: { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: '' },
      calibracion: SIN_CALIBRAR,

      calibrar: (clave, valor) => set((s) => ({ calibracion: conValor(s.calibracion, clave, valor) })),

      reemplazarCalibracion: (datos) => {
        const { calibracion, descartados } = limpiarCalibracion(datos);
        set({ calibracion });
        return descartados;
      },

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
          ...sinMarcaDeCliente(p, preguntaId),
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
        get().actualizarProyecto(id, { respuestas: { ...p.respuestas, [preguntaId]: respuesta }, ...sinMarcaDeCliente(p, preguntaId) });
      },

      eliminarProyecto: (id) => set((s) => {
        const resto = { ...s.proyectos };
        delete resto[id];
        return { proyectos: resto };
      }),

      importarProyecto: (p, etiquetaCopia) => {
        const existe = !!get().proyectos[p.id];
        const proyecto: ProyectoGuardado = existe ? { ...p, id: nuevoId(), etiqueta: limpiarEtiqueta(etiquetaCopia) } : p;
        set((s) => ({ proyectos: { ...s.proyectos, [proyecto.id]: proyecto } }));
        return proyecto.id;
      },

      duplicarProyecto: (id, etiqueta) => {
        const p = get().proyectos[id];
        if (!p) return null;
        const t = ahora();
        // Copia profunda: la copia no comparte objetos con el original.
        const copia: ProyectoGuardado = { ...structuredClone(p), id: nuevoId(), creado: t, actualizado: t };
        delete copia.archivado;
        const e = limpiarEtiqueta(etiqueta);
        if (e) copia.etiqueta = e; else delete copia.etiqueta;
        set((s) => ({ proyectos: { ...s.proyectos, [copia.id]: copia } }));
        return copia.id;
      },

      etiquetarProyecto: (id, etiqueta) => set((s) => {
        const p = s.proyectos[id];
        if (!p) return s;
        const { etiqueta: _anterior, ...resto } = p;
        const e = limpiarEtiqueta(etiqueta);
        return { proyectos: { ...s.proyectos, [id]: { ...resto, ...(e ? { etiqueta: e } : {}), actualizado: ahora() } } };
      }),

      archivarProyecto: (id, archivado) => set((s) => {
        const p = s.proyectos[id];
        if (!p) return s;
        const { archivado: _anterior, ...resto } = p;
        return { proyectos: { ...s.proyectos, [id]: { ...resto, ...(archivado ? { archivado: true as const } : {}), actualizado: ahora() } } };
      }),

      restaurarRespaldo: (lista, ajustes, calibracion) => {
        const actuales = get().proyectos;
        const proyectos = { ...actuales };
        const resumen: ResumenRestauracion = { agregados: 0, actualizados: 0, sinCambios: 0, ajustesRestaurados: false };
        for (const p of lista) {
          const actual = actuales[p.id];
          if (!actual) { proyectos[p.id] = p; resumen.agregados += 1; }
          else if (p.actualizado > actual.actualizado) { proyectos[p.id] = p; resumen.actualizados += 1; }
          else resumen.sinCambios += 1;
        }
        const a = get().ajustes;
        const vacios = !a.consultor.trim() && !a.logoConsultor;
        const nuevos = ajustes && vacios ? { ...a, ...ajustes } : a;
        resumen.ajustesRestaurados = !!ajustes && vacios;
        // La calibración del archivo entra solo si aquí no hay una propia (como los ajustes).
        const delArchivo = calibracion ? limpiarCalibracion(calibracion).calibracion : SIN_CALIBRAR;
        let cal = get().calibracion;
        if (Object.keys(delArchivo.valores).length) {
          resumen.calibracionRestaurada = Object.keys(cal.valores).length === 0;
          if (resumen.calibracionRestaurada) cal = delArchivo;
        }
        set({ proyectos, ajustes: nuevos, calibracion: cal });
        return resumen;
      },

      crearProyectoCliente: (inv) => {
        const existente = Object.values(get().proyectos).find((p) => p.invitacion?.idOrigen === inv.id);
        if (existente) return existente.id;
        const id = get().crearProyecto({
          nombre: inv.nombre, sinNombre: inv.sinNombre, nicho: inv.nicho, etapa: inv.etapa, modo: 'guiado', duracion: inv.duracion, tratoInterfaz: inv.trato,
        });
        get().actualizarProyecto(id, { invitacion: { idOrigen: inv.id, ...(inv.consultor ? { consultor: inv.consultor } : {}) } });
        return id;
      },

      marcarEnviado: (id, fecha = new Date()) => {
        const p = get().proyectos[id];
        if (p?.invitacion) get().actualizarProyecto(id, { invitacion: { ...p.invitacion, enviado: fecha.toISOString() } });
      },

      recibirRespuestas: (id, dev, modo) => {
        const p = get().proyectos[id];
        if (!p) return null;
        const r = mezclarRespuestas(p, dev, modo, new Date());
        get().actualizarProyecto(id, { respuestas: r.respuestas, deCliente: r.deCliente, clienteRecibido: dev.enviado });
        return r.resumen;
      },

      crearDesdeRespuestas: (dev) => {
        if (get().proyectos[dev.id]) return dev.id;
        const t = ahora();
        const datos: DatosNuevoProyecto = {
          nombre: dev.nombre, sinNombre: !dev.nombre, nicho: dev.nicho, etapa: dev.etapa, modo: 'guiado', duracion: dev.duracion, tratoInterfaz: dev.trato,
        };
        const base: ProyectoGuardado = {
          id: dev.id, versionEsquema: VERSION_ESQUEMA, nombre: dev.nombre, nicho: dev.nicho, modo: 'guiado', duracion: dev.duracion,
          tratoInterfaz: dev.trato, respuestas: {}, propuestas: [], contradiccionesMantenidas: [], creado: t, actualizado: t,
        };
        base.respuestas = respuestasDeConfiguracion(base, datos);
        set((s) => ({ proyectos: { ...s.proyectos, [dev.id]: base } }));
        get().recibirRespuestas(dev.id, dev, 'reemplazar');
        return dev.id;
      },

      marcarRespaldo: (fecha = new Date()) => set((s) => ({ ajustes: { ...s.ajustes, ultimoRespaldo: fecha.toISOString() } })),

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
      storage: createJSONStorage(() => ({
        ...almacenamientoSeguro,
        // Nada se escribe antes de leer lo guardado: un cambio temprano pisaría los proyectos con una lista vacía.
        // (La marca se pone al terminar la lectura, así una migración de versión sí alcanza a guardarse.)
        getItem: async (k: string) => {
          try { return await almacenamientoSeguro.getItem(k); } finally { lecturaTerminada = true; }
        },
        setItem: (k: string, v: string) => (lecturaTerminada ? almacenamientoSeguro.setItem(k, v) : Promise.resolve()),
      })),
      partialize: (s) => ({ proyectos: s.proyectos, ajustes: s.ajustes, calibracion: s.calibracion }),
    },
  ),
);

/** true cuando los proyectos ya se leyeron del almacenamiento (IndexedDB es asíncrono). Antes de eso no se muestra nada que pueda escribir. */
export function useHidratado(): boolean {
  return useSyncExternalStore(
    (avisar) => useApp.persist.onFinishHydration(() => avisar()),
    () => useApp.persist.hasHydrated(),
    () => false,
  );
}
