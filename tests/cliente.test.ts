// Fase 3, bloque 2: enlace para que el cliente responda desde su celular y devuelva sus respuestas sin servidor.
import { beforeEach, describe, expect, it } from 'vitest';
import {
  archivoRespuestas, codificarDevolucion, codificarInvitacion, comprimir, conflictosDe, descomprimir, enlaceDevolucion,
  enlaceInvitacion, leerDevolucion, leerInvitacion, limpiarValor, mezclarRespuestas, respuestasParaEnviar, urlWhatsApp,
  type Devolucion, type Invitacion,
} from '../src/features/cliente/enlace';
import { filtrarBiblioteca, FILTRO_INICIAL } from '../src/features/projects/biblioteca';
import { leerArchivo } from '../src/store/importar';
import { useApp, type Ajustes, type DatosNuevoProyecto } from '../src/store/store';
import type { ProyectoGuardado } from '../src/types';

const AJUSTES: Ajustes = { tratoPorDefecto: 'tu', tema: 'sistema', mostrarPasion: true, consultor: '' };
const base: DatosNuevoProyecto = { nombre: 'Café La Montaña', sinNombre: false, nicho: 'agro_natural', etapa: 'idea', modo: 'guiado', duracion: 'expres', tratoInterfaz: 'tu' };
const crear = (d: Partial<DatosNuevoProyecto> = {}) => useApp.getState().crearProyecto({ ...base, ...d });
const proyecto = (id: string) => useApp.getState().proyectos[id];
const BASE = 'https://ejemplo.github.io/brujula-de-marca/';
const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

const invitacion = (x: Partial<Invitacion> = {}): Invitacion => ({
  id: 'p-123', nombre: 'Café La Montaña', sinNombre: false, nicho: 'agro_natural', etapa: 'idea', duracion: 'expres', trato: 'usted', consultor: 'Ana Gómez', ...x,
});

describe('compresión para enlaces', () => {
  it('ida y vuelta con tildes, eñes y emojis, solo con caracteres seguros para una URL', async () => {
    const texto = JSON.stringify({ a: 'Pañuelos de la abuela, ¡con cariño! ☕🌱', b: 'x'.repeat(500) });
    const c = await comprimir(texto);
    expect(c).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(c.length).toBeLessThan(texto.length);
    expect(await descomprimir(c)).toBe(texto);
  });

  it('lo que no se puede leer devuelve null en vez de romper', async () => {
    expect(await descomprimir('z!!!')).toBeNull();
    expect(await descomprimir('zAAAA')).toBeNull();
    expect(await descomprimir('')).toBeNull();
  });
});

describe('invitación (enlace del consultor al cliente)', () => {
  it('ida y vuelta: sector, nombre, trato, duración, etapa y consultor viajan después del #', async () => {
    const url = await enlaceInvitacion(BASE, invitacion());
    expect(url.startsWith(`${BASE}#/cliente/`)).toBe(true);
    const datos = url.slice(`${BASE}#/cliente/`.length);
    expect(await leerInvitacion(datos)).toEqual(invitacion());
  });

  it('rechaza sectores que no existen, versiones nuevas y datos ajenos; recorta los textos largos', async () => {
    expect(await leerInvitacion(await codificarInvitacion(invitacion({ nicho: 'inventado' })))).toBeNull();
    expect(await leerInvitacion(await comprimir(JSON.stringify({ app: 'otra', tipo: 'invitacion' })))).toBeNull();
    expect(await leerInvitacion(await comprimir(JSON.stringify({ app: 'brujula-de-marca', tipo: 'invitacion', v: 99, id: 'x', nicho: 'agro_natural' })))).toBeNull();
    const larga = await leerInvitacion(await codificarInvitacion(invitacion({ nombre: 'N'.repeat(500), consultor: 'C'.repeat(500) })));
    expect(larga?.nombre.length).toBeLessThanOrEqual(120);
    expect(larga?.consultor?.length).toBeLessThanOrEqual(120);
    const rara = await leerInvitacion(await codificarInvitacion({ ...invitacion(), duracion: 'eterna' as never, trato: 'vos' as never }));
    expect(rara?.duracion).toBe('expres');
    expect(rara?.trato).toBe('tu');
  });

  it('el enlace de la invitación es corto (cabe en un QR y en un mensaje)', async () => {
    const url = await enlaceInvitacion(BASE, invitacion());
    expect(url.length).toBeLessThan(400);
  });
});

describe('respuestas que devuelve el cliente', () => {
  it('limpia los valores: sin fotos ni datos incrustados, con largos y profundidad acotados', () => {
    expect(limpiarValor({ colores: ['#112233'], miniatura: FOTO, conservar: ['colores'] })).toEqual({ colores: ['#112233'], conservar: ['colores'] });
    expect(limpiarValor({ colores: ['#112233', '#445566'], miniaturas: [FOTO, FOTO] })).toEqual({ colores: ['#112233', '#445566'] });
    expect(limpiarValor(['a', FOTO, 'b'])).toEqual(['a', 'b']);
    expect((limpiarValor('x'.repeat(10_000)) as string).length).toBe(3000);
    expect(limpiarValor(Number.NaN)).toBeUndefined();
    expect(limpiarValor(JSON.parse('{"__proto__":{"malo":1},"bien":2}'))).toEqual({ bien: 2 });
    let hondo: unknown = 'fondo';
    for (let i = 0; i < 20; i++) hondo = [hondo];
    expect(JSON.stringify(limpiarValor(hondo)).length).toBeLessThan(40);
  });

  it('el cliente envía solo sus respuestas: sin la configuración (A1 a A3) y con «Aún no lo sé» marcado', () => {
    const id = crear();
    useApp.getState().responder(id, 'B1', 'Que el café de la vereda llegue a la mesa');
    useApp.getState().responder(id, 'A5', { colores: ['#6B3E26'], miniatura: FOTO, conservar: ['colores'] });
    useApp.getState().marcarNoSe(id, 'B6', true);
    const r = respuestasParaEnviar(proyecto(id));
    expect(Object.keys(r).sort()).toEqual(['A5', 'B1', 'B6']);
    expect(r.B1).toEqual({ valor: 'Que el café de la vereda llegue a la mesa' });
    expect(r.A5).toEqual({ valor: { colores: ['#6B3E26'], conservar: ['colores'] } });
    expect(r.B6.noSe).toBe(true);
  });

  it('ida y vuelta de la devolución; descarta preguntas desconocidas y la configuración', async () => {
    const dev: Devolucion = {
      id: 'p-123', nombre: 'Café La Montaña', nicho: 'agro_natural', etapa: 'idea', duracion: 'expres', trato: 'usted', enviado: '2026-12-15T10:00:00.000Z',
      respuestas: { B1: { valor: 'Propósito' }, B6: { valor: null, noSe: true } },
    };
    const url = await enlaceDevolucion(BASE, dev);
    expect(url.startsWith(`${BASE}#/respuestas/`)).toBe(true);
    expect(await leerDevolucion(url.slice(`${BASE}#/respuestas/`.length))).toEqual(dev);
    const sucia = await codificarDevolucion({ ...dev, respuestas: { ...dev.respuestas, Z9: { valor: 'x' }, A1: { valor: { texto: 'Otro nombre' } } } });
    expect(Object.keys((await leerDevolucion(sucia))!.respuestas).sort()).toEqual(['B1', 'B6']);
    expect(await leerDevolucion(await comprimir('[1,2]'))).toBeNull();
  });

  it('si el enlace queda muy largo, va como archivo que «Importar» reconoce', async () => {
    const datos = await codificarDevolucion({ id: 'p-1', nombre: '', nicho: 'agro_natural', duracion: 'expres', trato: 'tu', enviado: '2026-12-15T10:00:00.000Z', respuestas: {} });
    const r = leerArchivo(archivoRespuestas(datos));
    expect(r).toEqual({ ok: true, tipo: 'respuestasCliente', datos });
    expect(leerArchivo(archivoRespuestas('no vale!')).ok).toBe(false);
  });

  it('el mensaje de WhatsApp lleva el texto codificado', () => {
    expect(urlWhatsApp('Hola & chao #1')).toBe('https://wa.me/?text=Hola%20%26%20chao%20%231');
  });
});

describe('mezclar las respuestas del cliente con el proyecto', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, ajustes: { ...AJUSTES } }));
  const dev = (respuestas: Devolucion['respuestas']): Devolucion => ({
    id: 'x', nombre: 'Café La Montaña', nicho: 'agro_natural', duracion: 'expres', trato: 'tu', enviado: '2026-12-15T10:00:00.000Z', respuestas,
  });

  it('detecta conflictos solo donde las dos partes respondieron distinto', () => {
    const id = crear();
    useApp.getState().responder(id, 'B1', 'Mío');
    useApp.getState().responder(id, 'B2', 'Igual');
    useApp.getState().marcarNoSe(id, 'B3', true);
    const d = dev({ B1: { valor: 'Del cliente' }, B2: { valor: 'Igual' }, B3: { valor: 'Del cliente' }, B4: { valor: 'Nueva' } });
    expect(conflictosDe(proyecto(id), d)).toEqual(['B1']);
  });

  it('«solo las que faltan» conserva lo del consultor; «reemplazar» usa lo del cliente; las del cliente quedan marcadas', () => {
    const id = crear();
    useApp.getState().responder(id, 'B1', 'Mío');
    const d = dev({ B1: { valor: 'Del cliente' }, B4: { valor: 'Nueva' }, B6: { valor: null, noSe: true } });
    const ahora = new Date('2026-12-15T12:00:00Z');

    const faltantes = mezclarRespuestas(proyecto(id), d, 'faltantes', ahora);
    expect(faltantes.respuestas.B1.valor).toBe('Mío');
    expect(faltantes.respuestas.B4.valor).toBe('Nueva');
    expect(faltantes.respuestas.B6.noSeAun).toBe(true);
    expect(faltantes.deCliente).toEqual(['B4']);
    expect(faltantes.resumen).toEqual({ agregadas: 1, reemplazadas: 0, conservadas: 1, sinCambios: 0, pendientes: 1 });

    const reemplazo = mezclarRespuestas(proyecto(id), d, 'reemplazar', ahora);
    expect(reemplazo.respuestas.B1.valor).toBe('Del cliente');
    expect(reemplazo.deCliente).toEqual(['B1', 'B4']);
    expect(reemplazo.resumen).toEqual({ agregadas: 1, reemplazadas: 1, conservadas: 0, sinCambios: 0, pendientes: 1 });
  });

  it('un «Aún no lo sé» del cliente nunca borra una respuesta real', () => {
    const id = crear();
    useApp.getState().responder(id, 'B6', 'Visión del consultor');
    const r = mezclarRespuestas(proyecto(id), dev({ B6: { valor: null, noSe: true } }), 'reemplazar', new Date());
    expect(r.respuestas.B6.valor).toBe('Visión del consultor');
    expect(r.respuestas.B6.noSeAun).toBeUndefined();
  });
});

describe('store: proyecto del cliente y recepción', () => {
  beforeEach(() => useApp.setState({ proyectos: {}, ajustes: { ...AJUSTES } }));

  it('abrir la invitación crea el proyecto del cliente una sola vez, con su configuración y trato', () => {
    const inv = invitacion();
    const id = useApp.getState().crearProyectoCliente(inv);
    expect(useApp.getState().crearProyectoCliente(inv)).toBe(id);
    const p = proyecto(id);
    expect(p.invitacion).toEqual({ idOrigen: 'p-123', consultor: 'Ana Gómez' });
    expect(p.nombre).toBe('Café La Montaña');
    expect(p.tratoInterfaz).toBe('usted');
    expect(p.modo).toBe('guiado');
    expect(p.respuestas.A3.valor).toBe('idea');
  });

  it('los proyectos de cliente no salen en la biblioteca', () => {
    crear();
    useApp.getState().crearProyectoCliente(invitacion());
    const lista = filtrarBiblioteca(Object.values(useApp.getState().proyectos), FILTRO_INICIAL, (x) => x);
    expect(lista).toHaveLength(1);
    expect(lista[0].invitacion).toBeUndefined();
  });

  it('recibir guarda las respuestas marcadas y la fecha; responder después quita la marca', () => {
    const id = crear();
    const d: Devolucion = { id, nombre: 'Café La Montaña', nicho: 'agro_natural', duracion: 'expres', trato: 'tu', enviado: '2026-12-15T10:00:00.000Z', respuestas: { B1: { valor: 'Del cliente' }, B4: { valor: 'Nueva' } } };
    const resumen = useApp.getState().recibirRespuestas(id, d, 'faltantes');
    expect(resumen?.agregadas).toBe(2);
    expect(proyecto(id).deCliente).toEqual(['B1', 'B4']);
    expect(proyecto(id).clienteRecibido).toBe('2026-12-15T10:00:00.000Z');
    useApp.getState().responder(id, 'B1', 'Lo ajusté yo');
    expect(proyecto(id).deCliente).toEqual(['B4']);
    useApp.getState().marcarNoSe(id, 'B4', true);
    expect(proyecto(id).deCliente).toEqual([]);
  });

  it('si el proyecto no está en este navegador, se crea uno nuevo con el mismo id y las respuestas', () => {
    const d: Devolucion = { id: 'p-de-otro-equipo', nombre: 'Huellitas', nicho: 'mascotas', etapa: 'idea', duracion: 'completo', trato: 'usted', enviado: '2026-12-15T10:00:00.000Z', respuestas: { B1: { valor: 'Cuidar' } } };
    const id = useApp.getState().crearDesdeRespuestas(d);
    expect(id).toBe('p-de-otro-equipo');
    const p: ProyectoGuardado = proyecto(id);
    expect([p.nombre, p.nicho, p.duracion, p.tratoInterfaz]).toEqual(['Huellitas', 'mascotas', 'completo', 'usted']);
    expect(p.respuestas.B1.valor).toBe('Cuidar');
    expect(p.deCliente).toEqual(['B1']);
  });

  it('marcar como enviado guarda la fecha en el proyecto del cliente', () => {
    const id = useApp.getState().crearProyectoCliente(invitacion());
    useApp.getState().marcarEnviado(id, new Date('2026-12-15T11:00:00Z'));
    expect(proyecto(id).invitacion?.enviado).toBe('2026-12-15T11:00:00.000Z');
  });
});

describe('código QR de la invitación', () => {
  // Con nombres largos el enlace ronda 330 caracteres (versión 13). Hasta la versión 15 (83 módulos con el borde),
  // el QR de 288 px deja unos 3,5 px por módulo, que la cámara de un celular lee sin problema en una pantalla.
  it('el enlace cabe en un QR fácil de escanear, aun con nombres largos', async () => {
    const { encode } = await import('uqr');
    const url = await enlaceInvitacion(BASE, invitacion({ nombre: 'Panadería y Pastelería La Abuela Rosa', consultor: 'María Fernanda Gómez Restrepo' }));
    expect(encode(url, { ecc: 'M' }).version).toBeLessThanOrEqual(15);
  });
});
