// Plugin de Vite que genera sw.js en el build: guarda en caché los archivos del build (HTML, JS, CSS y la
// fuente de la app) para que funcione sin conexión después de la primera carga. Las fuentes de marca no se
// precargan: se descargan al previsualizarlas y quedan en una caché aparte que sobrevive a las actualizaciones.
// Sin dependencias: la lista de archivos sale del propio bundle y su huella define la versión de la caché.
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

/** Fuentes que se cargan bajo demanda: todas menos Inter variable, la letra de la interfaz. */
export const esFuenteDeMarca = (archivo: string) => /\.(woff2?|ttf)$/.test(archivo) && !/(^|\/)inter-[a-z-]+-wght-normal/.test(archivo);

export function sinConexion(): Plugin {
  return {
    name: 'brujula-sin-conexion',
    apply: 'build',
    generateBundle(_opciones, bundle) {
      const archivos = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !esFuenteDeMarca(f));
      const lista = ['./', ...archivos.map((f) => `./${f}`), './favicon.svg'];
      const version = createHash('sha256').update(lista.join('\n')).digest('hex').slice(0, 12);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: plantilla(version, lista) });
    },
  };
}

function plantilla(version: string, lista: string[]) {
  return `// Generado en el build por scripts/sinConexion.ts. No editar a mano.
const CACHE = 'brujula-${version}';
const FUENTES = 'fuentes-de-marca';
const ARCHIVOS = ${JSON.stringify(lista)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('brujula-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Navegación: primero la red (para recibir versiones nuevas); sin conexión, la página guardada.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true })));
    return;
  }
  // Archivos: primero la caché; lo que no esté (p. ej. fuentes que se cargan bajo demanda) se guarda al pedirlo.
  // Las fuentes van a su propia caché, que no se borra al actualizar la app.
  // ignoreVary: el servidor puede mandar «Vary: Origin» y los scripts de módulo piden con otras cabeceras.
  const fuente = /\.(woff2?|ttf)$/.test(new URL(req.url).pathname);
  e.respondWith(caches.match(req, { ignoreVary: true }).then((guardado) => guardado || fetch(req).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(fuente ? FUENTES : CACHE).then((c) => c.put(req, copia)); }
    return res;
  })));
});
`;
}
