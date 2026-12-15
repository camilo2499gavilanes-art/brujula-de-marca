// Dónde se guardan los proyectos: IndexedDB (mucho más espacio que localStorage) y localStorage como respaldo.
// Reglas:
// - Al guardar se intenta IndexedDB; si funciona, se borra la copia de localStorage. Si falla, se guarda en localStorage.
//   Por eso, si localStorage tiene algo, siempre es lo más reciente (o lo que había antes de la Fase 3).
// - Al leer, lo de localStorage se migra a IndexedDB y se libera; si no hay nada ahí, se lee IndexedDB.
// - Si los dos fallan, la app sigue y muestra un aviso (useEstadoGuardado).
import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';

export interface BaseClaveValor {
  leer: (clave: string) => Promise<string | null>;
  escribir: (clave: string, valor: string) => Promise<void>;
  borrar: (clave: string) => Promise<void>;
}
export type BaseLocal = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface Dependencias {
  idb: () => BaseClaveValor | null;
  local: () => BaseLocal | null;
  alFallar: () => void;
}

export function crearAlmacenamiento({ idb, local, alFallar }: Dependencias): StateStorage<Promise<void>> {
  const leerLocal = (clave: string) => { try { return local()?.getItem(clave) ?? null; } catch { return null; } };
  const borrarLocal = (clave: string) => { try { local()?.removeItem(clave); } catch { /* sin localStorage no hay nada que borrar */ } };
  const enIdb = async (clave: string, valor: string) => {
    const base = idb();
    if (!base) return false;
    try { await base.escribir(clave, valor); return true; } catch { return false; }
  };

  return {
    getItem: async (clave) => {
      const delLocal = leerLocal(clave);
      if (delLocal !== null) {
        if (await enIdb(clave, delLocal)) borrarLocal(clave);
        return delLocal;
      }
      try { return (await idb()?.leer(clave)) ?? null; } catch { return null; }
    },
    setItem: async (clave, valor) => {
      if (await enIdb(clave, valor)) { borrarLocal(clave); return; }
      try {
        const l = local();
        if (!l) throw new Error('sin localStorage');
        l.setItem(clave, valor);
      } catch { alFallar(); }
    },
    removeItem: async (clave) => {
      try { await idb()?.borrar(clave); } catch { /* se intenta igual en localStorage */ }
      borrarLocal(clave);
    },
  };
}

// ───────── IndexedDB real (una base, una tienda de clave → texto) ─────────

const BASE = 'brujula-de-marca';
const TIENDA = 'estado';
let conexion: Promise<IDBDatabase> | null = null;

function abrir(): Promise<IDBDatabase> {
  conexion ??= new Promise<IDBDatabase>((ok, mal) => {
    const pedido = indexedDB.open(BASE, 1);
    pedido.onupgradeneeded = () => { pedido.result.createObjectStore(TIENDA); };
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => mal(pedido.error);
    pedido.onblocked = () => mal(new Error('IndexedDB bloqueada'));
  }).catch((e) => { conexion = null; throw e; });
  return conexion;
}

function transaccion<T>(modo: IDBTransactionMode, accion: (t: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return abrir().then((bd) => new Promise<T>((ok, mal) => {
    const tx = bd.transaction(TIENDA, modo);
    const pedido = accion(tx.objectStore(TIENDA));
    tx.oncomplete = () => ok(pedido.result);
    tx.onerror = () => mal(tx.error);
    tx.onabort = () => mal(tx.error ?? new Error('transacción cancelada'));
  }));
}

const idbReal: BaseClaveValor = {
  leer: (clave) => transaccion('readonly', (t) => t.get(clave)).then((v) => (typeof v === 'string' ? v : null)),
  escribir: (clave, valor) => transaccion('readwrite', (t) => t.put(valor, clave)).then(() => undefined),
  borrar: (clave) => transaccion('readwrite', (t) => t.delete(clave)).then(() => undefined),
};

const hayIdb = () => typeof indexedDB !== 'undefined';
const localReal = (): BaseLocal | null => { try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; } };

function probar(): boolean {
  if (hayIdb()) return true;
  try {
    const k = '__brujula_prueba__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export const useEstadoGuardado = create<{ disponible: boolean }>(() => ({ disponible: probar() }));

export const almacenamientoSeguro = crearAlmacenamiento({
  idb: () => (hayIdb() ? idbReal : null),
  local: localReal,
  alFallar: () => useEstadoGuardado.setState({ disponible: false }),
});

/** Espacio que el navegador dice usar y tener para este sitio, si lo informa. */
export async function espacioDelNavegador(): Promise<{ usado: number; cuota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e && typeof e.usage === 'number' && typeof e.quota === 'number' ? { usado: e.usage, cuota: e.quota } : null;
  } catch {
    return null;
  }
}
