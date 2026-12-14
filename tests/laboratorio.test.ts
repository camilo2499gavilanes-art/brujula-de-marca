// Acciones del laboratorio de color en el store y su paso por exportar/importar.
import { beforeEach, describe, expect, it } from 'vitest';
import { useApp } from '../src/store/store';
import { analizar } from '../src/store/useAnalisis';
import { leerProyecto, serializarProyecto } from '../src/store/importar';

const crear = () => useApp.getState().crearProyecto({ nombre: 'Sazón de la 5', sinNombre: false, nicho: 'restaurantes', modo: 'guiado', duracion: 'expres', tratoInterfaz: 'tu' });
const proyecto = (id: string) => useApp.getState().proyectos[id];

describe('laboratorio de color en el store', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('el análisis trae objetivo y cuatro propuestas desde el primer momento', () => {
    const a = analizar(proyecto(crear()));
    expect(a.color.propuestas).toHaveLength(4);
    expect(a.color.objetivo.manual).toBe(false);
  });

  it('mover el punto a mano cambia el objetivo y se puede volver al calculado', () => {
    const id = crear();
    const calculado = analizar(proyecto(id)).color.objetivo.punto;
    useApp.getState().moverObjetivo(id, { x: 0.9, y: 0.9, croma: 0.9 });
    const movido = analizar(proyecto(id)).color.objetivo;
    expect(movido.punto).toEqual({ x: 0.9, y: 0.9, croma: 0.9 });
    expect(movido.calculado).toEqual(calculado);
    useApp.getState().moverObjetivo(id);
    expect(analizar(proyecto(id)).color.objetivo).toMatchObject({ punto: calculado, manual: false });
  });

  it('un color editado queda fijo aunque cambien las respuestas, y se puede liberar', () => {
    const id = crear();
    const s = useApp.getState();
    s.fijarColor(id, 'equilibrio', 'acento', '#7b2cbf');
    s.responder(id, 'E2', { tranquila_energica: 7, cercana_exclusiva: 7 });
    let eq = analizar(proyecto(id)).color.propuestas.find((p) => p.estrategia === 'equilibrio')!;
    expect(eq.colores.acento).toBe('#7B2CBF');
    expect(eq.fijos.acento).toBe('bloqueado');
    s.fijarColor(id, 'equilibrio', 'acento', null);
    eq = analizar(proyecto(id)).color.propuestas.find((p) => p.estrategia === 'equilibrio')!;
    expect(eq.fijos.acento).toBeUndefined();
  });

  it('"Otra opción" cambia la familia de esa propuesta y no la de las demás', () => {
    const id = crear();
    const antes = analizar(proyecto(id)).color.propuestas;
    useApp.getState().otraOpcion(id, 'atrevida');
    const despues = analizar(proyecto(id)).color.propuestas;
    expect(despues[3].familiaId).not.toBe(antes[3].familiaId);
    expect(despues.slice(0, 3).map((p) => p.familiaId)).toEqual(antes.slice(0, 3).map((p) => p.familiaId));
  });

  it('el punto manual, los colores fijados y la propuesta elegida sobreviven a exportar e importar', () => {
    const id = crear();
    const s = useApp.getState();
    s.moverObjetivo(id, { x: -0.5, y: 0.2, croma: 0.7 });
    s.fijarColor(id, 'sector', 'principal', '#2E8B57');
    s.otraOpcion(id, 'diferencia');
    s.elegirPropuesta(id, 'sector');
    const r = leerProyecto(serializarProyecto(proyecto(id)));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.proyecto.objetivoManual).toEqual({ x: -0.5, y: 0.2, croma: 0.7 });
    expect(r.proyecto.edicionesColor).toEqual({ sector: { bloqueados: { principal: '#2E8B57' }, variante: 0 }, diferencia: { bloqueados: {}, variante: 1 } });
    expect(r.proyecto.propuestaElegidaId).toBe('sector');
  });

  it('al importar descarta valores de color inválidos', () => {
    const r = leerProyecto(JSON.stringify({
      id: 'x', versionEsquema: 1, respuestas: {}, objetivoManual: { x: 'a', y: 0, croma: 0 },
      edicionesColor: { sector: { bloqueados: { principal: 'rojo', acento: '#abc' }, variante: -3 }, otra: {} }, propuestaElegidaId: 'inventada',
    }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.proyecto.objetivoManual).toBeUndefined();
    expect(r.proyecto.edicionesColor).toEqual({ sector: { bloqueados: { acento: '#AABBCC' }, variante: 0 } });
    expect(r.proyecto.propuestaElegidaId).toBeUndefined();
  });
});

describe('tipografía y voz en el store', () => {
  beforeEach(() => useApp.setState({ proyectos: {} }));

  it('el análisis trae tres pares, escala, perfil de voz y textos', () => {
    const a = analizar(proyecto(crear()));
    expect(a.tipografia.pares).toHaveLength(3);
    expect(a.tipografia.activo).toBe(a.tipografia.pares[0]);
    expect(a.tipografia.escala[0].px).toBe(16);
    expect(a.voz.esloganes).toHaveLength(5);
    expect(a.voz.plataforma.map((p) => p.clave)).toEqual(['proposito', 'mision', 'promesa', 'posicionamiento', 'unicidad', 'pitch']);
  });

  it('elegir la propuesta de color cambia el primer par tipográfico', () => {
    const id = crear();
    useApp.getState().elegirPropuesta(id, 'atrevida');
    const a = analizar(proyecto(id));
    expect(a.tipografia.pares[0].familiaId).toBe(a.color.propuestas[3].familiaId);
  });

  it('elegir un par lo vuelve el activo; con null vuelve al primero', () => {
    const id = crear();
    const segundo = analizar(proyecto(id)).tipografia.pares[1];
    useApp.getState().elegirTipografia(id, segundo);
    expect(proyecto(id).tipografiaElegida).toEqual({ titulos: segundo.titulos, texto: segundo.texto });
    expect(analizar(proyecto(id)).tipografia.activo.id).toBe(segundo.id);
    useApp.getState().elegirTipografia(id, null);
    expect(analizar(proyecto(id)).tipografia.activo.id).toBe('paleta');
  });

  it('un público de 55+ sube la escala y trae el par de legibilidad', () => {
    const id = crear();
    useApp.getState().responder(id, 'C1', { rangos: ['r65'], texto: '' });
    const a = analizar(proyecto(id));
    expect(a.tipografia.mayor).toBe(true);
    expect(a.tipografia.escala[0].px).toBe(20);
    expect(a.tipografia.pares[2].tipo).toBe('legibilidad');
  });

  it('editar un texto, volver al sugerido y elegir eslogan', () => {
    const id = crear();
    const s = useApp.getState();
    s.editarTexto(id, 'eslogan1', 'Sabor de casa.');
    s.elegirEslogan(id, 1);
    let a = analizar(proyecto(id));
    expect(a.voz.esloganes[1]).toMatchObject({ texto: 'Sabor de casa.', editado: true });
    expect(a.voz.muestras.find((m) => m.clave === 'firma')!.texto).toContain('Sabor de casa.');
    s.editarTexto(id, 'eslogan1', null);
    a = analizar(proyecto(id));
    expect(a.voz.esloganes[1].editado).toBe(false);
    s.elegirEslogan(id, 9);
    expect(proyecto(id).esloganElegido).toBe(4);
  });

  it('cambiar G1 a vos conjuga todos los textos al voseo sin recargar', () => {
    const id = crear();
    useApp.getState().responder(id, 'G1', 'vos');
    const a = analizar(proyecto(id));
    expect(a.voz.perfil.trato).toBe('vos');
    expect(a.voz.muestras.map((m) => m.texto).join(' ')).toMatch(/Escribinos/);
  });

  it('par, textos y eslogan sobreviven a exportar e importar; lo inválido se descarta', () => {
    const id = crear();
    const s = useApp.getState();
    s.elegirTipografia(id, { titulos: 'Lora', texto: 'Nunito Sans' });
    s.editarTexto(id, 'bio', 'Mi bio');
    s.editarTexto(id, 'mision', 'Mi misión');
    s.editarTexto(id, 'prompt_midjourney_en', 'A warm logo --ar 1:1');
    s.elegirEslogan(id, 3);
    const r = leerProyecto(serializarProyecto(proyecto(id)));
    expect(r.ok && r.proyecto).toMatchObject({
      tipografiaElegida: { titulos: 'Lora', texto: 'Nunito Sans' },
      textosEditados: { bio: 'Mi bio', mision: 'Mi misión', prompt_midjourney_en: 'A warm logo --ar 1:1' }, esloganElegido: 3,
    });
    const malo = leerProyecto(JSON.stringify({
      id: 'x', versionEsquema: 1, respuestas: {}, tipografiaElegida: { titulos: 'Comic Sans', texto: 'Lora' },
      textosEditados: { bio: 3, inventada: 'x', pitch: 'Hola', prompt_dalle_en: 'x' }, esloganElegido: 'dos',
    }));
    expect(malo.ok).toBe(true);
    if (!malo.ok) return;
    expect(malo.proyecto.tipografiaElegida).toBeUndefined();
    expect(malo.proyecto.textosEditados).toEqual({ pitch: 'Hola' });
    expect(malo.proyecto.esloganElegido).toBeUndefined();
  });
});
