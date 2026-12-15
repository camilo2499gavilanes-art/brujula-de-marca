// Plugin de Vite que genera sw.js en el build: guarda en caché los archivos del build (HTML, JS, CSS y la
// fuente de la app) para que funcione sin conexión después de la primera carga. Las fuentes de marca no se
// precargan: se descargan al previsualizarlas y quedan en una caché aparte que sobrevive a las actualizaciones.
// Sin dependencias: la lista de archivos sale del propio bundle y su huella define la versión de la caché.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** Fuentes que se cargan bajo demanda: todas menos Inter variable, la letra de la interfaz. */
export const esFuenteDeMarca = (archivo: string) => /\.(woff2?|ttf)$/.test(archivo) && !/(^|\/)inter-[a-z-]+-wght-normal/.test(archivo);

/** Fragmentos que solo sirven con conexión (el SDK de Anthropic para la IA opcional): no se precargan.
 *  Si se usan, el service worker los guarda igual en la primera descarga. */
const soloConRed = (c: { type: string; facadeModuleId?: string | null; isDynamicEntry?: boolean }) =>
  c.type === 'chunk' && !!c.isDynamicEntry && /[\\/]node_modules[\\/]@anthropic-ai[\\/]sdk[\\/]/.test(c.facadeModuleId ?? '');

export function sinConexion(): Plugin {
  let lista: string[] = [];
  return {
    name: 'brujula-sin-conexion',
    apply: 'build',
    // Al final: Vite borra en su generateBundle los .js vacíos que deja importar solo CSS (p. ej. cada fuente).
    // Si la lista se armara antes, nombraría archivos que no existen y la instalación del service worker fallaría.
    enforce: 'post',
    generateBundle(_opciones, bundle) {
      const archivos = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html' && !esFuenteDeMarca(f) && !soloConRed(bundle[f]));
      lista = ['./', ...archivos.map((f) => `./${f}`), './favicon.svg'];
      const version = createHash('sha256').update(lista.join('\n')).digest('hex').slice(0, 12);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: plantilla(version, lista) });
    },
    // Comprobación: cada archivo de la precarga existe en dist/. Si no, el build falla en vez de publicar un sw.js roto.
    writeBundle(opciones) {
      const dir = opciones.dir ?? 'dist';
      const faltan = lista.filter((f) => f !== './' && !existsSync(join(dir, f)));
      if (faltan.length) throw new Error(`sw.js precarga archivos que no existen: ${faltan.join(', ')}`);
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
  const fuente = /\\.(woff2?|ttf)$/.test(new URL(req.url).pathname);
  e.respondWith(caches.match(req, { ignoreVary: true }).then((guardado) => guardado || fetch(req).then((res) => {
    if (res.ok) { const copia = res.clone(); caches.open(fuente ? FUENTES : CACHE).then((c) => c.put(req, copia)); }
    return res;
  })));
});
`;
}
