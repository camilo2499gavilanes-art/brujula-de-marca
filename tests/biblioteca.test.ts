// Fase 3, bloque 1: almacenamiento en IndexedDB con migración, respaldo completo, acciones de la biblioteca y comparación.
import { beforeEach, describe, expect, it } from 'vitest';
import { crearAlmacenamiento, type BaseClaveValor, type BaseLocal } from '../src/store/almacenamiento';
import { leerArchivo, leerProyecto, serializarProyecto, serializarRespaldo } from '../src/store/importar';
import { useApp, type Ajustes, type DatosNuevoProyecto } from '../src/store/store';
import {
  datosComparacion, estadoDe, filtrarBiblioteca, FILTRO_INICIAL, formatoBytes, normalizar, numeroDeCopia, paletasParecidas, tamanoProyecto,
} from '../src/features/projects/biblioteca';
import { analizar } from '../src/store/useAnalisis';
import { VERSION_ESQUEMA, type ProyectoGuardado } from '../src/types';

// ───────── Almacenamiento ─────────

function memoriaIdb(falla = false): BaseClaveValor & { datos: Map<string, string> } {
  const datos = new Map<string, string>();
  return {
    datos,
    leer: async (k) => { if (falla) throw new Error('idb'); return datos.get(k) ?? null; },
    escribir: async (k, v) => { if (falla) throw new Error('idb'); datos.set(k, v); },
    borrar: async (k) => { if (falla) throw new Error('idb'); datos.delete(k); },
  };
}
function memoriaLocal(falla = false): BaseLocal & { datos: Map<string, string> } {
  const datos = new Map<string, string>();
  return {
    datos,
    getItem: (k) => { if (falla) throw new Error('ls'); return datos.get(k) ?? null; },
    setItem: (k, v) => { if (falla) throw new Error('ls'); datos.set(k, v); },
    removeItem: (k) => { if (falla) throw new Error('ls'); datos.delete(k); },
  };
}

describe('almacenamiento: IndexedDB con localStorage de respaldo', () => {
  it('migra lo que había en localStorage a IndexedDB al leer, y libera localStorage', async () => {
    const idb = memoriaIdb(), local = memoriaLocal();
    local.datos.set('k', '{"viejo":1}');
    const a = crearAlmacenamiento({ idb: () => idb, local: () => local, alFallar: () => {} });
    expect(await a.getItem('k')).toBe('{"viejo":1}');
    expect(idb.datos.get('k')).toBe('{"viejo":1}');
    expect(local.datos.has('k')).toBe(false);
  });

  it('si la migración no puede escribir en IndexedDB, devuelve lo de localStorage y no lo borra', async () => {
    const local = memoriaLocal();
    local.datos.set('k', 'v');
    const a = crearAlmacenamiento({ idb: () => memoriaIdb(true), local: () => local, alFallar: () => {} });
    expect(await a.getItem('k')).toBe('v');
    expect(local.datos.get('k')).toBe('v');
  });

  it('localStorage, si tiene algo, siempre es más reciente que IndexedDB (solo se escribe ahí cuando IndexedDB falla)', async () => {
    const idb = memoriaIdb(), local = memoriaLocal();
    idb.datos.set('k', 'viejo');
    local.datos.set('k', 'nuevo');
    const a = crearAlmacenamiento({ idb: () => idb, local: () => local, alFallar: () => {} });
    expect(await a.getItem('k')).toBe('nuevo');
    expect(idb.datos.get('k')).toBe('nuevo');
  });

  it('guarda en IndexedDB y, si falla, en localStorage; si los dos fallan, avisa', async () => {
    let fallos = 0;
    const idb = memoriaIdb(), local = memoriaLocal();
    await crearAlmacenamiento({ idb: () => idb, local: () => local, alFallar: () => fallos++ }).setItem('k', '1');
    expect(idb.datos.get('k')).toBe('1');
    expect(local.datos.has('k')).toBe(false);

    const local2 = memoriaLocal();
    await crearAlmacenamiento({ idb: () => memoriaIdb(true), local: () => local2, alFallar: () => fallos++ }).setItem('k', '2');
    expect(local2.datos.get('k')).toBe('2');
    expect(fallos).toBe(0);

    await crearAlmacenamiento({ idb: () => null, local: () => memoriaLocal(true), alFallar: () => fallos++ }).setItem('k', '3');
    expect(fallos).toBe(1);
  });

  it('sin IndexedDB ni localStorage (por ejemplo en Node), leer devuelve null sin romper', async () => {
    const a = crearAlmacenamiento({ idb: () => null, local: () => null, alFallar: () => {} });
    expect(await a.getItem('k')).toBeNull();
    await a.removeItem('k');
  });
});

// ───────── Store: duplicar, etiquetar, archivar, importar y restaurar ─────────

const base: DatosNuevoProyecto = { nombre: 'Café La Montaña', sinNombre: false, nicho: 'agro_natural', modo: 'guiado', duracion: 'expres', tratoInterfaz: 'tu' };
const crear = (d: Partial<DatosNuevoProyecto> = {}) => useApp.getState().crearProyecto({ ...base, ...d });
const proyecto = (id: string) => useApp.getState().proyectos[id];
const AJUSTES: Ajustes = { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: '' };

describe('acciones de la biblioteca en el store', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, ajustes: { ...AJUSTES } }));

  it('duplicar copia respuestas y decisiones, conserva el nombre de la marca y pone una etiqueta', () => {
    const id = crear();
    const s = useApp.getState();
    s.responder(id, 'B1', 'Café de finca para las casas de la ciudad.');
    s.fijarColor(id, 'sector', 'principal', '#6B3E26');
    s.elegirPropuesta(id, 'sector');
    s.editarTexto(id, 'bio', 'Café de finca.');
    s.archivarProyecto(id, true);
    const copia = s.duplicarProyecto(id, 'Dirección cálida')!;
    expect(copia).not.toBe(id);
    const p = proyecto(copia), o = proyecto(id);
    expect(p.nombre).toBe('Café La Montaña');
    expect(p.respuestas.A1.valor).toEqual(o.respuestas.A1.valor);
    expect(p.respuestas.B1.valor).toBe(o.respuestas.B1.valor);
    expect(p.edicionesColor).toEqual(o.edicionesColor);
    expect(p.propuestaElegidaId).toBe('sector');
    expect(p.textosEditados).toEqual({ bio: 'Café de finca.' });
    expect(p.etiqueta).toBe('Dirección cálida');
    expect(p.archivado).toBeUndefined();
    // Una copia no comparte objetos con el original: editar una no toca la otra.
    s.editarTexto(copia, 'bio', 'Otra bio');
    expect(proyecto(id).textosEditados).toEqual({ bio: 'Café de finca.' });
    expect(s.duplicarProyecto('no-existe', 'x')).toBeNull();
  });

  it('la etiqueta se recorta, tiene un máximo y vacía se quita', () => {
    const id = crear();
    useApp.getState().etiquetarProyecto(id, '  Para el cliente  ');
    expect(proyecto(id).etiqueta).toBe('Para el cliente');
    useApp.getState().etiquetarProyecto(id, 'x'.repeat(200));
    expect(proyecto(id).etiqueta).toHaveLength(60);
    useApp.getState().etiquetarProyecto(id, '   ');
    expect(proyecto(id).etiqueta).toBeUndefined();
  });

  it('archivar y desarchivar', () => {
    const id = crear();
    useApp.getState().archivarProyecto(id, true);
    expect(proyecto(id).archivado).toBe(true);
    useApp.getState().archivarProyecto(id, false);
    expect(proyecto(id).archivado).toBeUndefined();
  });

  it('importar un proyecto que ya existe crea una copia con etiqueta, sin cambiar el nombre de la marca', () => {
    const id = crear();
    const r = leerProyecto(serializarProyecto(proyecto(id)));
    if (!r.ok) throw new Error('no leyó');
    const nuevo = useApp.getState().importarProyecto(r.proyecto, 'Copia importada');
    expect(nuevo).not.toBe(id);
    expect(proyecto(nuevo).nombre).toBe('Café La Montaña');
    expect(proyecto(nuevo).etiqueta).toBe('Copia importada');
    // Si no existe, entra tal cual.
    useApp.setState({ proyectos: {} });
    expect(useApp.getState().importarProyecto(r.proyecto, 'Copia importada')).toBe(id);
    expect(proyecto(id).etiqueta).toBeUndefined();
  });

  it('restaurar un respaldo agrega lo que falta, actualiza solo con versiones más nuevas y no borra nada', () => {
    const viejo = crear();
    const queda = crear({ nombre: 'Solo aquí' });
    const respaldoDe = { ...proyecto(viejo) };
    const s = useApp.getState();
    s.responder(viejo, 'B1', 'Respuesta más nueva que el respaldo.');
    const otro: ProyectoGuardado = { ...proyecto(queda), id: 'de-otro-equipo', nombre: 'Panadería Sol', actualizado: '2026-01-01T00:00:00.000Z' };
    const actualizable: ProyectoGuardado = { ...proyecto(queda), etiqueta: 'Editada en otro equipo', actualizado: '2999-01-01T00:00:00.000Z' };

    const resumen = s.restaurarRespaldo([respaldoDe, otro, actualizable]);
    expect(resumen).toMatchObject({ agregados: 1, actualizados: 1, sinCambios: 1, ajustesRestaurados: false });
    expect(proyecto(viejo).respuestas.B1.valor).toBe('Respuesta más nueva que el respaldo.');
    expect(proyecto('de-otro-equipo').nombre).toBe('Panadería Sol');
    expect(proyecto(queda).etiqueta).toBe('Editada en otro equipo');
    expect(Object.keys(useApp.getState().proyectos)).toHaveLength(3);
  });

  it('los ajustes del respaldo solo entran si los actuales están vacíos (sin nombre ni logo de consultor)', () => {
    const r1 = useApp.getState().restaurarRespaldo([], { consultor: 'Estudio Brújula', tema: 'oscuro' });
    expect(r1.ajustesRestaurados).toBe(true);
    expect(useApp.getState().ajustes).toMatchObject({ consultor: 'Estudio Brújula', tema: 'oscuro' });
    const r2 = useApp.getState().restaurarRespaldo([], { consultor: 'Otro estudio' });
    expect(r2.ajustesRestaurados).toBe(false);
    expect(useApp.getState().ajustes.consultor).toBe('Estudio Brújula');
  });

  it('marcar el respaldo guarda la fecha', () => {
    useApp.getState().marcarRespaldo(new Date('2026-12-14T10:00:00Z'));
    expect(useApp.getState().ajustes.ultimoRespaldo).toBe('2026-12-14T10:00:00.000Z');
  });
});

// ───────── Archivo de respaldo ─────────

describe('archivo de respaldo', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, ajustes: { ...AJUSTES } }));

  it('ida y vuelta: todos los proyectos y los ajustes, con etiqueta y archivado', () => {
    const a = crear();
    const b = crear({ nombre: 'Panadería Sol', nicho: 'restaurantes' });
    useApp.getState().etiquetarProyecto(a, 'Dirección A');
    useApp.getState().archivarProyecto(b, true);
    const ajustes: Ajustes = { ...AJUSTES, consultor: 'Estudio Brújula', logoConsultor: 'data:image/png;base64,iVBORw0KGgo=' };
    const texto = serializarRespaldo(Object.values(useApp.getState().proyectos), ajustes, new Date('2026-12-14T10:00:00Z'));
    const r = leerArchivo(texto);
    if (!r.ok || r.tipo !== 'respaldo') throw new Error('no es respaldo');
    expect(r.proyectos).toHaveLength(2);
    expect(r.descartados).toBe(0);
    expect(r.proyectos.find((p) => p.id === a)?.etiqueta).toBe('Dirección A');
    expect(r.proyectos.find((p) => p.id === b)?.archivado).toBe(true);
    expect(r.ajustes).toMatchObject({ consultor: 'Estudio Brújula', logoConsultor: 'data:image/png;base64,iVBORw0KGgo=' });
  });

  it('un proyecto dañado dentro del respaldo se descarta y se cuenta, sin perder los demás', () => {
    const a = crear();
    const datos = JSON.parse(serializarRespaldo([proyecto(a)], AJUSTES));
    datos.proyectos.push({ hola: 1 });
    const r = leerArchivo(JSON.stringify(datos));
    if (!r.ok || r.tipo !== 'respaldo') throw new Error('no es respaldo');
    expect(r.proyectos).toHaveLength(1);
    expect(r.descartados).toBe(1);
  });

  it('leerArchivo también acepta un proyecto suelto y rechaza versiones nuevas y archivos ajenos', () => {
    const a = crear();
    expect(leerArchivo(serializarProyecto(proyecto(a)))).toMatchObject({ ok: true, tipo: 'proyecto' });
    const nuevo = JSON.parse(serializarRespaldo([], AJUSTES));
    nuevo.versionEsquema = VERSION_ESQUEMA + 1;
    expect(leerArchivo(JSON.stringify(nuevo))).toMatchObject({ ok: false, error: 'versionNueva' });
    expect(leerArchivo('[1,2]')).toEqual({ ok: false, error: 'noProyecto' });
    expect(leerArchivo('no')).toEqual({ ok: false, error: 'noJson' });
  });

  it('valida los ajustes: un logo que no es PNG o un tema raro no entran', () => {
    const datos = JSON.parse(serializarRespaldo([], AJUSTES));
    datos.ajustes = { consultor: 'x'.repeat(500), tema: 'rosado', logoConsultor: 'javascript:alert(1)', mostrarPasion: 'sí' };
    const r = leerArchivo(JSON.stringify(datos));
    if (!r.ok || r.tipo !== 'respaldo') throw new Error('no es respaldo');
    expect(r.ajustes?.consultor).toHaveLength(120);
    expect(r.ajustes?.tema).toBeUndefined();
    expect(r.ajustes?.logoConsultor).toBeUndefined();
    expect(r.ajustes?.mostrarPasion).toBeUndefined();
  });
});

// ───────── Lógica de la biblioteca ─────────

describe('biblioteca: buscar, filtrar, ordenar y comparar', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, ajustes: { ...AJUSTES } }));
  const nombreNicho = (id: string) => ({ agro_natural: 'Agro y café', restaurantes: 'Restaurantes', mascotas: 'Mascotas' } as Record<string, string>)[id] ?? id;
  const lista = () => Object.values(useApp.getState().proyectos);

  it('normaliza tildes y mayúsculas', () => {
    expect(normalizar('  Café ÑANDÚ ')).toBe('cafe nandu');
  });

  it('busca sin importar tildes, en nombre, etiqueta y sector, y oculta los archivados salvo que se pidan', () => {
    const cafe = crear();
    const pan = crear({ nombre: 'Panadería Sol', nicho: 'restaurantes' });
    const perro = crear({ nombre: 'Huellitas', nicho: 'mascotas' });
    useApp.getState().etiquetarProyecto(pan, 'Cliente de Juan');
    useApp.getState().archivarProyecto(perro, true);
    const ids = (f: Partial<typeof FILTRO_INICIAL>) => filtrarBiblioteca(lista(), { ...FILTRO_INICIAL, ...f }, nombreNicho).map((p) => p.id).sort();
    expect(ids({ texto: 'cafe' })).toEqual([cafe]);
    expect(ids({ texto: 'juan' })).toEqual([pan]);
    expect(ids({ texto: 'restaurantes' })).toEqual([pan]);
    expect(ids({ texto: 'sol pan' })).toEqual([pan]);
    expect(ids({})).toEqual([cafe, pan].sort());
    expect(ids({ archivados: true })).toEqual([perro]);
    expect(ids({ nicho: 'agro_natural' })).toEqual([cafe]);
  });

  it('el estado distingue en curso de cuestionario completo, y el filtro lo usa', () => {
    const id = crear();
    expect(estadoDe(proyecto(id))).toBe('en_curso');
    const recorrido = analizar(proyecto(id)).recorrido;
    for (const p of recorrido) if (!proyecto(id).respuestas[p.id]) useApp.getState().marcarNoSe(id, p.id, true);
    // «Aún no lo sé» cuenta como respondida para el avance, igual que en el cuestionario.
    const avance = analizar(proyecto(id)).avance;
    expect(estadoDe(proyecto(id))).toBe(avance.respondidas >= avance.total ? 'completo' : 'en_curso');
    expect(filtrarBiblioteca(lista(), { ...FILTRO_INICIAL, estado: estadoDe(proyecto(id)) }, nombreNicho)).toHaveLength(1);
  });

  it('ordena por nombre con reglas del español, por creación o por la última edición', () => {
    const a = crear({ nombre: 'Ñapa' });
    const b = crear({ nombre: 'Nube' });
    const c = crear({ nombre: 'Árbol' });
    useApp.setState((s) => ({ proyectos: {
      ...s.proyectos,
      [a]: { ...s.proyectos[a], creado: '2026-01-03T00:00:00Z', actualizado: '2026-02-01T00:00:00Z' },
      [b]: { ...s.proyectos[b], creado: '2026-01-02T00:00:00Z', actualizado: '2026-03-01T00:00:00Z' },
      [c]: { ...s.proyectos[c], creado: '2026-01-01T00:00:00Z', actualizado: '2026-01-15T00:00:00Z' },
    } }));
    const nombres = (orden: typeof FILTRO_INICIAL.orden) => filtrarBiblioteca(lista(), { ...FILTRO_INICIAL, orden }, nombreNicho).map((p) => p.nombre);
    expect(nombres('nombre')).toEqual(['Árbol', 'Nube', 'Ñapa']);
    expect(nombres('recientes')).toEqual(['Nube', 'Ñapa', 'Árbol']);
    expect(nombres('creados')).toEqual(['Ñapa', 'Nube', 'Árbol']);
  });

  it('mide el tamaño de un proyecto en bytes', () => {
    const p = proyecto(crear());
    expect(tamanoProyecto(p)).toBe(new TextEncoder().encode(JSON.stringify(p)).length);
  });

  it('avisa cuando dos marcas distintas del mismo sector usan casi el mismo color principal', () => {
    const a = crear({ nombre: 'Café La Montaña' });
    const b = crear({ nombre: 'Café del Sur' });
    const c = crear({ nombre: 'Panadería Sol', nicho: 'restaurantes' });
    const copia = useApp.getState().duplicarProyecto(a, 'Dirección B')!;
    const principales: Record<string, string> = { [a]: '#6B3E26', [b]: '#6C3F27', [c]: '#6B3E26', [copia]: '#6B3E26' };
    const parecidos = paletasParecidas(lista(), (p) => principales[p.id]);
    // Solo a-b: c es de otro sector y la copia es la misma marca (mismo nombre).
    expect(parecidos).toHaveLength(1);
    expect([parecidos[0].a, parecidos[0].b].sort()).toEqual([a, b].sort());
    expect(parecidos[0].distancia).toBeLessThan(0.1);
    useApp.getState().archivarProyecto(b, true);
    expect(paletasParecidas(lista(), (p) => principales[p.id])).toHaveLength(0);
  });

  it('los datos de comparación salen del mismo análisis que el kit', () => {
    const id = crear();
    const p = proyecto(id);
    const d = datosComparacion(p);
    const a = analizar(p);
    expect(d.nombre).toBe('Café La Montaña');
    expect(d.dimensiones.map((x) => x.valor)).toEqual(Object.values(a.personalidad.dimensiones));
    expect(d.colores.map((c) => c.hex)).toEqual([a.color.activa.colores.principal, a.color.activa.colores.secundario, a.color.activa.colores.acento, a.color.activa.colores.neutro_oscuro, a.color.activa.colores.neutro_claro]);
    expect(d.par).toEqual({ titulos: a.tipografia.activo.titulos, texto: a.tipografia.activo.texto });
    expect(d.solidez).toEqual({ cumplidos: a.kit.solidez.cumplidos, total: 9 });
    expect(d.colores.every((c) => c.nombre.length > 0)).toBe(true);
  });
});

describe('biblioteca: tamaños y copias', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, ajustes: { ...AJUSTES } }));

  it('escribe los tamaños en español', () => {
    expect(formatoBytes(820)).toBe('820 B');
    expect(formatoBytes(12_698)).toBe('12,4 KB');
    expect(formatoBytes(3 * 1024 * 1024)).toBe('3 MB');
  });

  it('numera las copias de una misma marca, sin importar tildes', () => {
    const a = crear({ nombre: 'Café La Montaña' });
    expect(numeroDeCopia(Object.values(useApp.getState().proyectos), 'cafe la montana')).toBe(1);
    useApp.getState().duplicarProyecto(a, 'Copia');
    expect(numeroDeCopia(Object.values(useApp.getState().proyectos), 'Café La Montaña')).toBe(2);
  });
});
