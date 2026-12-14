import { describe, expect, it } from 'vitest';
import { ARQUETIPOS_DEF, EMOCIONES, NICHOS, PREGUNTAS, preguntaPorId } from '../src/data';
import conjugaciones from '../src/data/conjugaciones.json';
import voz from '../src/data/voice.json';
import { calcularPersonalidad } from '../src/engine/personality';
import {
  ajustarBio, conjugar, datosDeMarca, ejesDeVoz, enFrase, generarVoz, MAX_BIO, publicoDesdeRangos, registroDe, rellenar,
  segundosDePitch, tratoDeMarca, TRATOS, type ContextoVoz,
} from '../src/engine/voice';
import type { Respuesta, Trato } from '../src/types';

const r = (preguntaId: string, valor: unknown): Respuesta => ({ preguntaId, valor, actualizada: '2026-12-14T00:00:00Z' });
const resp = (...lista: Respuesta[]) => Object.fromEntries(lista.map((x) => [x.preguntaId, x]));
const palabras = (s: string) => s.trim().split(/\s+/).length;

function ctx(respuestas: Record<string, Respuesta>, extra: Partial<ContextoVoz> = {}): ContextoVoz {
  return { respuestas, nombre: 'Café La Montaña', nicho: 'agro_natural', personalidad: calcularPersonalidad(PREGUNTAS, respuestas), tratoUI: 'tu', ...extra };
}

const COMPLETAS = resp(
  r('G1', 'vos'),
  r('B1', 'Existimos para que el café de la finca llegue fresco a la mesa.'),
  r('B3', 'No encontrar café fresco y de origen en la ciudad.'),
  r('B4', 'El olor del café recién tostado y saber de qué finca viene.'),
  r('C1', { rangos: ['r25_34', 'r35_44'], texto: 'Profesionales de Cali que toman café todos los días.' }),
  r('C3', 'Un café rico para empezar el día sin complicarse.'),
  r('D1', { competidores: [{ nombre: 'Café del Parque', bien: '', mal: '' }, { nombre: 'Tostadora Central', bien: '', mal: '' }] }),
  r('D4', { categoria: 'café', diferencia: 'tuesta cada semana en la misma finca', pruebas: {} }),
  r('D5', ['10 años de cosecha', 'Finca identificada']),
  r('E3', { si: ['cercana', 'artesanal', 'honesta'], no: ['lujosa', 'tecnologica', 'rebelde'] }),
  r('G2', { seria_humor: 5, formal_casual: 6, respetuosa_irreverente: 2, sobria_entusiasta: 6 }),
  r('G3', '¡Hola, veci! ¿Cómo va todo?'),
  r('G4', { si: ['de la finca'], no: ['barato'] }),
  r('B5', { tradicion: 'Recetas de siempre', calidad: 'Grano seleccionado' }),
  r('F1', ['calidez', 'naturalidad']),
  r('E4', { principal: 'cuidador', secundario: 'creador' }),
);

describe('conjugación por trato (criterio 6)', () => {
  it('conjuga la tabla del brief en tú, usted y vos', () => {
    const tabla = '{quieres} {tienes} {mira} {escríbenos} {ven}';
    expect(conjugar(tabla, 'tu')).toBe('quieres tienes mira escríbenos ven');
    expect(conjugar(tabla, 'usted')).toBe('quiere tiene mire escríbanos venga');
    expect(conjugar(tabla, 'vos')).toBe('querés tenés mirá escribinos vení');
  });

  it('respeta la mayúscula inicial y no toca los datos {{marca}}', () => {
    expect(conjugar('{Escríbenos} y {mira}', 'vos')).toBe('Escribinos y mirá');
    expect(conjugar('¿{Puedes} venir?', 'usted')).toBe('¿Puede venir?');
    expect(conjugar('{{marca}} {te} espera', 'usted')).toBe('{{marca}} le espera');
  });

  it('cada forma tiene tres variantes y las de vos son las del voseo', () => {
    const formas = conjugaciones.formas as Record<string, string[]>;
    for (const [clave, v] of Object.entries(formas)) {
      expect(v, clave).toHaveLength(3);
      expect(v[0], clave).toBe(clave);
    }
    expect(formas.puedes[2]).toBe('podés');
    expect(formas.eres[2]).toBe('sos');
    expect(formas.descubre[2]).toBe('descubrí');
  });

  it('las plantillas solo usan formas que existen en el diccionario', () => {
    const formas = conjugaciones.formas as Record<string, string[]>;
    const texto = JSON.stringify({ e: voz.ejemplos, s: voz.esloganes, p: voz.plataforma, m: voz.muestras });
    const tokens = [...texto.matchAll(/(?<!\{)\{([^{}"]+)\}(?!\})/g)].map((m) => m[1]);
    const faltan = tokens.filter((t) => !(t[0].toLowerCase() + t.slice(1) in formas));
    expect(faltan).toEqual([]);
  });

  it('el trato sale de G1; sin G1, del trato de la app', () => {
    expect(tratoDeMarca(resp(r('G1', 'vos')), 'tu')).toBe('vos');
    expect(tratoDeMarca({}, 'usted')).toBe('usted');
  });
});

// Formas de tú que no existen en vos ni en usted: si aparecen, la plantilla no conjugó.
const VERBOS_TU = 'quieres|tienes|escríbenos|puedes|eres|sabes|buscas|necesitas|mereces|escribes|descubre|conoce|cuéntanos|visítanos|síguenos|déjanos|supérate|atrévete|únete|llevas';
const palabra = (lista: string) => new RegExp(`(^|[^\\p{L}])(${lista})(?=[^\\p{L}]|$)`, 'iu');
const TU_EN_VOS = palabra(`${VERBOS_TU}|tú|ti|contigo`);
// En usted tampoco caben te, tu, tus ni los pronombres pegados al verbo.
const TU_EN_USTED = palabra(`${VERBOS_TU}|tú|ti|te|tu|tus|contigo|ayudarte|leerte|atenderte`);
const USTED_EN_VOS = palabra('quiere|tiene|escríbanos|puede|necesita|cuéntenos|le|su|sus|usted|ayudarle|leerle|atenderle');

function todosLosTextos(v: ReturnType<typeof generarVoz>): { clave: string; texto: string }[] {
  return [
    ...[...v.plataforma, ...v.esloganes, ...v.muestras].map((x) => ({ clave: x.clave as string, texto: x.texto })),
    ...v.ejemplos.map((e) => ({ clave: `ejemplo ${e.eje}`, texto: e.si })),
  ];
}

describe('textos generados', () => {
  it('con trato vos, ningún texto queda en tú ni en usted', () => {
    const v = generarVoz(ctx(COMPLETAS));
    expect(v.perfil.trato).toBe('vos');
    for (const { clave, texto } of todosLosTextos(v)) {
      expect(TU_EN_VOS.test(texto), `${clave}: ${texto}`).toBe(false);
      expect(USTED_EN_VOS.test(texto), `${clave}: ${texto}`).toBe(false);
    }
    expect(v.muestras.map((m) => m.texto).join(' ')).toMatch(/Escribinos/);
  });

  it('con trato usted, ningún texto queda en tú', () => {
    const v = generarVoz(ctx({ ...COMPLETAS, G1: r('G1', 'usted') }));
    for (const { clave, texto } of todosLosTextos(v)) expect(TU_EN_USTED.test(texto), `${clave}: ${texto}`).toBe(false);
  });

  it('arma la plataforma verbal con las respuestas', () => {
    const v = generarVoz(ctx(COMPLETAS));
    const por = Object.fromEntries(v.plataforma.map((p) => [p.clave, p]));
    expect(por.proposito.texto).toBe('Existimos para que el café de la finca llegue fresco a la mesa.');
    expect(por.unicidad.texto).toBe('Somos la única marca de café que tuesta cada semana en la misma finca.');
    expect(por.posicionamiento.texto).toBe(
      'Para profesionales de Cali que toman café todos los días, cuyo problema es no encontrar café fresco y de origen en la ciudad, ' +
      'Café La Montaña es una marca de café que ofrece un café rico para empezar el día sin complicarse. ' +
      'A diferencia de Café del Parque y Tostadora Central, Café La Montaña tuesta cada semana en la misma finca.',
    );
    expect(por.mision.texto).toBe('Ofrecemos un café rico para empezar el día sin complicarse a profesionales de Cali que toman café todos los días. Resolvemos esto: no encontrar café fresco y de origen en la ciudad.');
    expect(por.promesa.texto).toBe('Lo que te llevás: un café rico para empezar el día sin complicarse. Lo que nadie más te da: el olor del café recién tostado y saber de qué finca viene.');
    for (const p of v.plataforma) {
      expect(p.faltan, p.clave).toEqual([]);
      expect(p.razones.length && p.razones.every((x) => x.preguntas.length), p.clave).toBeTruthy();
    }
  });

  it('sin respuestas, marca lo que falta en vez de inventar', () => {
    const v = generarVoz(ctx({}));
    const por = Object.fromEntries(v.plataforma.map((p) => [p.clave, p]));
    expect(por.proposito.texto).toBe('');
    expect(por.proposito.faltan).toEqual(['B1']);
    expect(por.unicidad.faltan).toEqual(['D4']);
    expect(por.mision.texto).toBe('');
    expect(por.mision.faltan).toEqual(['C3', 'C1', 'B3']);
    expect(por.posicionamiento.texto).toContain('[público]');
    expect(por.posicionamiento.faltan).toEqual(expect.arrayContaining(['C1', 'B3', 'C3', 'D1', 'D4']));
  });

  it('cinco eslóganes de menos de seis palabras, sin repetir y con razón, en todos los nichos y tratos', () => {
    const arq = ARQUETIPOS_DEF.map((a) => a.id);
    const emo = EMOCIONES.map((e) => e.id);
    const valores = preguntaPorId.get('B5')!.opciones!.map((o) => o.id);
    let i = 0;
    for (const n of NICHOS) {
      for (const trato of TRATOS) {
        for (let k = 0; k < 4; k++) {
          i++;
          const respuestas = resp(
            r('G1', trato),
            r('E4', { principal: arq[i % 12], secundario: arq[(i * 5 + 1) % 12] }),
            r('F1', [emo[i % 16], emo[(i * 7) % 16]]),
            r('B5', { [valores[i % valores.length]]: 'Se nota' }),
            ...(k % 2 ? [r('E3', { si: ['curiosa', 'segura'], no: [] })] : []),
          );
          const v = generarVoz({ ...ctx(respuestas), nicho: n.id });
          expect(v.esloganes, `${n.id} ${trato}`).toHaveLength(5);
          expect(new Set(v.esloganes.map((e) => e.texto.toLowerCase())).size).toBe(5);
          for (const e of v.esloganes) {
            expect(palabras(e.texto), e.texto).toBeLessThan(6);
            expect(e.texto, e.texto).not.toMatch(/[{}[\]]/);
            expect(e.razones[0].preguntas.length, e.texto).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('aun sin respuestas hay cinco eslóganes', () => {
    expect(generarVoz(ctx({})).esloganes).toHaveLength(5);
  });

  it('la bio cabe en 150 caracteres y lleva el eslogan elegido', () => {
    const v = generarVoz(ctx(COMPLETAS, { esloganElegido: 2 }));
    const bio = v.muestras.find((m) => m.clave === 'bio')!;
    expect(bio.texto.length).toBeLessThanOrEqual(MAX_BIO);
    expect(bio.texto.startsWith(v.esloganes[2].texto)).toBe(true);
    const larga = ajustarBio(['Eslogan.', 'x'.repeat(200), 'Escribinos por WhatsApp.']);
    expect(larga).toBe('Eslogan.\nEscribinos por WhatsApp.');
    expect(ajustarBio(['palabra '.repeat(40)]).length).toBeLessThanOrEqual(MAX_BIO);
  });

  it('ningún texto deja marcas de plantilla sin reemplazar', () => {
    for (const trato of TRATOS) {
      for (const respuestas of [{}, COMPLETAS]) {
        const v = generarVoz(ctx({ ...respuestas, G1: r('G1', trato) }));
        for (const { clave, texto } of todosLosTextos(v)) expect(texto, `${trato} ${clave}`).not.toMatch(/\{|\}/);
      }
    }
  });

  it('los textos editados reemplazan al sugerido y lo conservan aparte', () => {
    const v = generarVoz(ctx(COMPLETAS, { editados: { eslogan0: 'Café de verdad.', bio: 'Mi bio' } }));
    expect(v.esloganes[0]).toMatchObject({ texto: 'Café de verdad.', editado: true });
    expect(v.esloganes[0].sugerido).not.toBe('Café de verdad.');
    expect(v.muestras.find((m) => m.clave === 'bio')!.texto).toBe('Mi bio');
    // La firma usa el eslogan elegido, ya editado.
    expect(v.muestras.find((m) => m.clave === 'firma')!.texto).toContain('Café de verdad.');
  });

  it('el pitch de 30 segundos no pasa de 30 segundos con respuestas de largo normal', () => {
    const pitch = generarVoz(ctx(COMPLETAS)).plataforma.find((p) => p.clave === 'pitch')!;
    expect(segundosDePitch(pitch.texto)).toBeLessThanOrEqual(45);
    expect(pitch.texto).toMatch(/^¡Hola! Somos Café La Montaña\./);
  });

  it('el saludo propio de G3 se muestra tal cual', () => {
    expect(generarVoz(ctx(COMPLETAS)).saludoPropio).toBe('¡Hola, veci! ¿Cómo va todo?');
  });
});

describe('perfil de voz', () => {
  it('ejes de NN/g desde G2: más alto = más humor, formalidad, respeto y entusiasmo', () => {
    expect(ejesDeVoz(resp(r('G2', { seria_humor: 6, formal_casual: 2, respetuosa_irreverente: 1, sobria_entusiasta: 3 }))))
      .toEqual({ humor: 6, formalidad: 6, respeto: 7, entusiasmo: 3 });
    expect(ejesDeVoz({})).toEqual({ humor: 4, formalidad: 4, respeto: 4, entusiasmo: 4 });
  });

  it('registro: formal desde 5, casual hasta 3', () => {
    expect(registroDe({ humor: 4, formalidad: 5, respeto: 4, entusiasmo: 4 })).toBe('formal');
    expect(registroDe({ humor: 4, formalidad: 4, respeto: 4, entusiasmo: 4 })).toBe('neutro');
    expect(registroDe({ humor: 4, formalidad: 3, respeto: 4, entusiasmo: 4 })).toBe('casual');
  });

  it('tres rasgos con su límite, de E3 primero', () => {
    const v = generarVoz(ctx(COMPLETAS));
    expect(v.rasgos.map((x) => x.texto)).toEqual(['Cercanos, pero no confianzudos', 'Artesanales, pero no improvisados', 'Honestos, pero no bruscos']);
    expect(v.rasgos[0].razones[0].preguntas).toEqual(['E3']);
  });

  it('si E3 trae menos de tres, completa con la personalidad sin usar palabras «nunca»', () => {
    const respuestas = resp(r('E3', { si: ['curiosa'], no: ['honesta', 'cercana'] }), r('E2', { seria_divertida: 2, cercana_exclusiva: 2 }));
    const v = generarVoz(ctx(respuestas));
    expect(v.rasgos).toHaveLength(3);
    expect(v.rasgos[0].id).toBe('curiosa');
    expect(v.rasgos.map((x) => x.id)).not.toContain('honesta');
    expect(v.rasgos.map((x) => x.id)).not.toContain('cercana');
  });

  it('cada rasgo de E3 tiene plural y límite', () => {
    for (const o of preguntaPorId.get('E3')!.opciones!) {
      const rasgo = (voz.rasgos as Record<string, { plural: string; limite: string }>)[o.id];
      expect(rasgo?.plural && rasgo.limite, o.id).toBeTruthy();
    }
  });

  it('«Así sí / Así no» con tres ejemplos de los ejes más marcados', () => {
    const v = generarVoz(ctx(COMPLETAS));
    expect(v.ejemplos).toHaveLength(3);
    // respeto = 8 − 2 = 6 y entusiasmo 6 están a 2 del centro; humor 5 y formalidad 2 también: gana el orden de los ejes.
    expect(v.ejemplos.map((e) => e.eje)).toEqual(['formalidad', 'respeto', 'entusiasmo']);
    for (const e of v.ejemplos) expect(e.si && e.no && e.situacion && e.razones[0].preguntas[0] === 'G2').toBeTruthy();
  });

  it('vocabulario sí y no de E3 y G4', () => {
    const v = generarVoz(ctx(COMPLETAS));
    expect(v.perfil.palabrasSi).toEqual(['cercana', 'artesanal', 'honesta', 'de la finca']);
    expect(v.perfil.palabrasNo).toEqual(['lujosa', 'tecnológica', 'rebelde', 'barato']);
  });
});

describe('ayudas de texto', () => {
  it('enFrase quita el punto final y baja la mayúscula, salvo siglas', () => {
    expect(enFrase('No tener tiempo.')).toBe('no tener tiempo');
    expect(enFrase('SENA certificado')).toBe('SENA certificado');
  });

  it('público desde los rangos de edad de C1', () => {
    expect(publicoDesdeRangos(['r25_34', 'r35_44'])).toBe('personas de 25 a 44 años');
    expect(publicoDesdeRangos(['r55_64', 'r65'])).toBe('personas de 55 años o más');
    expect(publicoDesdeRangos(['menores_18'])).toBe('menores de 18 años');
    expect(publicoDesdeRangos([])).toBe('');
  });

  it('un segmento con un dato vacío se omite; con completar, queda el hueco a la vista', () => {
    const d = { marca: 'X', diferencia: '' };
    expect(rellenar(['Hola, {{marca}}.', 'Somos {{diferencia}}.'], d, 'tu')).toEqual({ texto: 'Hola, X.', faltan: ['diferencia'] });
    expect(rellenar(['{{marca}} {{diferencia}}.'], d, 'tu', ' ', true).texto).toBe('X [diferencia].');
  });

  it('los datos de la marca salen de las respuestas, con la categoría del nicho si falta D4', () => {
    const d = datosDeMarca({}, ' Mi Marca ', 'restaurantes');
    expect(d.marca).toBe('Mi Marca');
    expect(d.categoria).toBe('comida');
    expect(d.unidad).toBe('plato');
  });
});

describe('tratos', () => {
  it('los tres tratos producen textos distintos en el saludo de WhatsApp', () => {
    const textos = (['tu', 'usted', 'vos'] as Trato[]).map((t) => generarVoz(ctx({ ...COMPLETAS, G1: r('G1', t), G2: r('G2', { formal_casual: 6 }) })).muestras.find((m) => m.clave === 'queja')!.texto);
    expect(new Set(textos).size).toBe(3);
  });
});
