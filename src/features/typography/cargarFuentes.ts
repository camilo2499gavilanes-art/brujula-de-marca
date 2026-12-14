// Carga de fuentes bajo demanda: cada letra se descarga solo cuando se previsualiza.
// El service worker guarda los archivos en la caché "fuentes-de-marca" para verlas sin conexión después.
import { useEffect, useState } from 'react';
import { fuentePorNombre } from '../../data';
import { CARGADORES } from './cargadores';

export type EstadoFuente = 'cargando' | 'lista' | 'error';

const promesas = new Map<string, Promise<void>>();
const MUESTRA = 'AaÁáÑñÜü¿¡';

export function cargarFuente(nombre: string, peso: number): Promise<void> {
  const clave = `${nombre}|${peso}`;
  let p = promesas.get(clave);
  if (!p) {
    const cargador = CARGADORES[nombre]?.[peso];
    p = (cargador ? cargador() : Promise.reject(new Error(`Sin cargador para ${clave}`)))
      .then(() => (typeof document !== 'undefined' && document.fonts ? document.fonts.load(`${peso} 16px "${nombre}"`, MUESTRA) : []))
      .then((caras) => { if (Array.isArray(caras) && caras.length === 0) throw new Error(`No cargó ${clave}`); });
    // Si falla (p. ej. sin conexión la primera vez), se puede reintentar más adelante.
    p.catch(() => promesas.delete(clave));
    promesas.set(clave, p);
  }
  return p;
}

const pesos = (nombre: string, rol: 'titulos' | 'texto') => {
  const f = fuentePorNombre.get(nombre);
  if (!f) return [];
  return rol === 'titulos' ? [f.pesoTitulo] : f.pesosTexto;
};

/** Familia CSS con un respaldo del mismo tipo, para que nada se vea roto mientras carga o si falla. */
export function pilaFuente(nombre: string): string {
  const categoria = fuentePorNombre.get(nombre)?.categoria;
  return `"${nombre}", ${categoria === 'serif' ? 'Georgia, "Times New Roman", serif' : 'system-ui, "Segoe UI", Roboto, sans-serif'}`;
}

export const pesoTitulo = (nombre: string) => fuentePorNombre.get(nombre)?.pesoTitulo ?? 700;

/** Carga el par (títulos y texto con sus pesos) al mostrarlo y devuelve en qué va. */
export function useFuentesPar(par: { titulos: string; texto: string } | undefined): EstadoFuente {
  const [estado, setEstado] = useState<EstadoFuente>('cargando');
  const titulos = par?.titulos;
  const texto = par?.texto;
  useEffect(() => {
    if (!titulos || !texto) return;
    let vigente = true;
    setEstado('cargando');
    const tareas = [...pesos(titulos, 'titulos').map((p) => cargarFuente(titulos, p)), ...pesos(texto, 'texto').map((p) => cargarFuente(texto, p))];
    Promise.all(tareas).then(
      () => { if (vigente) setEstado('lista'); },
      () => { if (vigente) setEstado('error'); },
    );
    return () => { vigente = false; };
  }, [titulos, texto]);
  return estado;
}
