// localStorage envuelto en try/catch: si el navegador no deja guardar, la app sigue y muestra un aviso.
import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';

export const useEstadoGuardado = create<{ disponible: boolean }>(() => ({ disponible: probar() }));

function probar(): boolean {
  try {
    const k = '__brujula_prueba__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

const marcarFallo = () => useEstadoGuardado.setState({ disponible: false });

export const almacenamientoSeguro: StateStorage = {
  getItem: (nombre) => {
    try { return window.localStorage.getItem(nombre); } catch { marcarFallo(); return null; }
  },
  setItem: (nombre, valor) => {
    try { window.localStorage.setItem(nombre, valor); } catch { marcarFallo(); }
  },
  removeItem: (nombre) => {
    try { window.localStorage.removeItem(nombre); } catch { marcarFallo(); }
  },
};
