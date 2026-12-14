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
