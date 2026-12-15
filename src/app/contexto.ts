import { createContext, useCallback, useContext } from 'react';
import { traducir, type TratoUI } from '../i18n';
import type { ProyectoGuardado } from '../types';
import type { Analisis } from '../store/useAnalisis';

export const TratoContexto = createContext<TratoUI>('tu');

/** Traduce una clave con sus variables, conjugada según el trato de la interfaz (del proyecto o de Ajustes). */
export function useT() {
  const trato = useContext(TratoContexto);
  return useCallback((clave: string, variables?: Record<string, string | number>) => traducir(clave, variables, trato), [trato]);
}
export function useTrato(): TratoUI {
  return useContext(TratoContexto);
}

export interface ContextoProyecto { proyecto: ProyectoGuardado; analisis: Analisis }
export const ProyectoContexto = createContext<ContextoProyecto | null>(null);

/** true dentro del recorrido del cliente (enlace): sin diagnóstico, sin modo Estudio y sin la configuración. */
export const ModoClienteContexto = createContext(false);
export const useModoCliente = () => useContext(ModoClienteContexto);

export function useProyecto(): ContextoProyecto {
  const c = useContext(ProyectoContexto);
  if (!c) throw new Error('useProyecto fuera de un proyecto');
  return c;
}
