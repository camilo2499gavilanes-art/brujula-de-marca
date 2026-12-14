import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listaHumana, nivelDimension } from '../src/engine/explain';
import { extraerColoresDominantes } from '../src/engine/extraerColores';
import { deltaEOK, nombreDeColor, normalizarHex } from '../src/engine/colorUtil';
import { leerProyecto, nombreArchivo, serializarProyecto } from '../src/store/importar';
import { existeClave, traducir } from '../src/i18n';
import { VERSION_ESQUEMA, type ProyectoGuardado } from '../src/types';
import es from '../src/i18n/es.json';

describe('explicaciones', () => {
  it('une listas en español, con "e" antes de sonido i', () => {
    expect(listaHumana(['Cercana'])).toBe('Cercana');
    expect(listaHumana(['Cercana', 'el valor Honestidad', 'el trato tú'])).toBe('Cercana, el valor Honestidad y el trato tú');
    expect(listaHumana(['cercana', 'inclusiva'])).toBe('cercana e inclusiva');
    expect(listaHumana(['cercana', 'hielo'])).toBe('cercana y hielo');
  });
  it('niveles de dimensión', () => {
    expect([80, 60, 50, 40, 20].map(nivelDimension)).toEqual(['alta', 'media_alta', 'neutra', 'media_baja', 'baja']);
  });
});

describe('color', () => {
  it('normaliza HEX y rechaza lo que no es color', () => {
    expect(normalizarHex('#abc')).toBe('#AABBCC');
    expect(normalizarHex('1f3a5f')).toBe('#1F3A5F');
    expect(normalizarHex('azul')).toBeNull();
    expect(normalizarHex('#12345')).toBeNull();
  });
  it('ΔE OK es 0 para colores iguales y nombra el color más cercano', () => {
    expect(deltaEOK('#1F3A5F', '#1F3A5F')).toBe(0);
    expect(nombreDeColor('#1E3B60')).toBe('Azul marino');
  });
  it('extrae los colores dominantes por frecuencia e ignora lo transparente', () => {
    const px: number[] = [];
    for (let i = 0; i < 60; i++) px.push(237, 121, 64, 255); // naranja
    for (let i = 0; i < 30; i++) px.push(31, 58, 95, 255); // azul
    for (let i = 0; i < 90; i++) px.push(0, 200, 0, 0); // transparente
    const colores = extraerColoresDominantes(px);
    expect(colores).toHaveLength(2);
    expect(deltaEOK(colores[0], '#ED7940')).toBeLessThan(0.02);
    expect(deltaEOK(colores[1], '#1F3A5F')).toBeLessThan(0.02);
  });
});

describe('importar y exportar', () => {
  const base: ProyectoGuardado = {
    id: 'p1', versionEsquema: VERSION_ESQUEMA, nombre: 'Sazón de la 5', nicho: 'restaurantes', modo: 'guiado', duracion: 'expres', tratoInterfaz: 'tu',
    respuestas: { B1: { preguntaId: 'B1', valor: 'Existimos para…', actualizada: '2026-12-14T10:00:00.000Z' } },
    propuestas: [], contradiccionesMantenidas: ['lujo_accesible'], creado: '2026-12-14T10:00:00.000Z', actualizado: '2026-12-14T10:00:00.000Z',
  };
  it('un proyecto exportado se vuelve a importar igual', () => {
    const r = leerProyecto(serializarProyecto(base));
    expect(r.ok && r.proyecto).toEqual(base);
  });
  it('rechaza archivos que no son proyectos o vienen de una versión nueva', () => {
    expect(leerProyecto('{no es json')).toEqual({ ok: false, error: 'noJson' });
    expect(leerProyecto('{"hola":1}')).toEqual({ ok: false, error: 'noProyecto' });
    expect(leerProyecto(JSON.stringify({ ...base, versionEsquema: VERSION_ESQUEMA + 1 }))).toMatchObject({ ok: false, error: 'versionNueva' });
  });
  it('completa campos faltantes con valores seguros', () => {
    const r = leerProyecto(JSON.stringify({ id: 'x', versionEsquema: 1, respuestas: {}, modo: 'raro' }));
    expect(r.ok && r.proyecto).toMatchObject({ nombre: '', modo: 'guiado', duracion: 'expres', tratoInterfaz: 'tu', propuestas: [] });
  });
  it('arma un nombre de archivo sin tildes ni espacios', () => {
    expect(nombreArchivo({ nombre: 'Sazón de la 5' }, new Date('2026-12-14T12:00:00Z'))).toBe('brujula-sazon-de-la-5-2026-12-14.json');
  });
});

describe('textos de la interfaz', () => {
  it('usa los textos del brief para bienvenida, diagnóstico y kit', () => {
    expect(traducir('inicio.bienvenida')).toBe('Vamos a construir la identidad de tu marca. Tú respondes con tus palabras y nosotros lo convertimos en colores, letras y mensajes. Toma unos 12 minutos.');
    expect(traducir('cuestionario.mitad')).toBe('Vas por la mitad. Lo que viene es lo más divertido: el color.');
    expect(traducir('diagnostico.intro', {}, 'usted')).toContain('ajústelo');
  });
  it('toda variante tú/usted tiene los dos textos', () => {
    const revisar = (nodo: unknown, ruta: string) => {
      if (!nodo || typeof nodo !== 'object' || Array.isArray(nodo)) return;
      const o = nodo as Record<string, unknown>;
      if ('tu' in o || 'usted' in o) {
        expect(typeof o.tu, ruta).toBe('string');
        expect(typeof o.usted, ruta).toBe('string');
        return;
      }
      for (const [k, v] of Object.entries(o)) revisar(v, `${ruta}.${k}`);
    };
    revisar(es, 'es');
  });
  it('ningún texto sin variante tú/usted le habla de tú a la persona', () => {
    // Palabras que delatan el tuteo. Si un texto las necesita, debe tener variantes { tu, usted }.
    const tuteo = /(^|[^\p{L}])(tú|tu|tus|te|ti|contigo|quieres|puedes|tienes|elige|decide|responde|revisa|haz|hazla|piensa|toca|sube|vuelve|ajusta|mira|usa|escribe|agrega|cambia|sigue|empieza|exporta|importa|eres|estás|vas|elegiste|marcaste|decidiste|respondiste)(?=[^\p{L}]|$)/iu;
    // Falsos positivos revisados: hablan del cliente o son la etiqueta de la opción.
    const permitidos = new Set(['es.configuracion.modoEstudioDesc', 'es.configuracion.tratoTu', 'es.diagnostico.faceta.autoimagen[1]', 'es.ajustes.tratoDesc', 'es.voz.trato.tu']);
    const encontrados: string[] = [];
    const revisar = (nodo: unknown, ruta: string) => {
      if (typeof nodo === 'string') { if (tuteo.test(nodo) && !permitidos.has(ruta)) encontrados.push(`${ruta}: ${nodo}`); return; }
      if (Array.isArray(nodo)) { nodo.forEach((x, i) => revisar(x, `${ruta}[${i}]`)); return; }
      if (!nodo || typeof nodo !== 'object') return;
      if ('tu' in nodo && 'usted' in nodo) return;
      for (const [k, v] of Object.entries(nodo)) revisar(v, `${ruta}.${k}`);
    };
    revisar(es, 'es');
    expect(encontrados).toEqual([]);
  });
  it('cada clave t("…") usada en el código existe en es.json', () => {
    const archivos: string[] = [];
    const recorrer = (dir: string) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) recorrer(p); else if (/\.tsx?$/.test(f)) archivos.push(p); } };
    recorrer(new URL('../src', import.meta.url).pathname);
    const faltan: string[] = [];
    for (const a of archivos) {
      for (const m of readFileSync(a, 'utf8').matchAll(/\b(?:t|traducir)\(\s*'([a-zA-Z0-9_.]+)'/g)) if (!existeClave(m[1])) faltan.push(`${m[1]} (${a.split('/src/')[1]})`);
    }
    expect(faltan).toEqual([]);
  });
});
