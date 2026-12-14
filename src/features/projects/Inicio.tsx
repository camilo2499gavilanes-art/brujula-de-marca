import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '../../app/contexto';
import { useApp } from '../../store/store';
import { leerProyecto } from '../../store/importar';
import { calcularAvance } from '../../engine/recorrido';
import { nichoPorId, PREGUNTAS } from '../../data';
import { descargarProyecto } from '../export/descargar';
import { Aviso, Boton, BotonLink, Tarjeta, Titulo, Subtitulo } from '../../ui/componentes';
import { IconoBasura, IconoDescargar, IconoMas, IconoSubir } from '../../ui/Iconos';
import { NichoIcono } from './NichoIcono';

const fecha = (iso: string) => {
  try { return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)); } catch { return iso; }
};

export function Inicio() {
  const t = useT();
  const navegar = useNavigate();
  const proyectos = useApp((s) => s.proyectos);
  const eliminar = useApp((s) => s.eliminarProyecto);
  const importar = useApp((s) => s.importarProyecto);
  const archivo = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);
  // Confirmación dentro de la tarjeta (no window.confirm: algunos marcos la bloquean y no es accesible).
  const [porEliminar, setPorEliminar] = useState<string | null>(null);
  const lista = Object.values(proyectos).sort((a, b) => b.actualizado.localeCompare(a.actualizado));

  async function alImportar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const r = leerProyecto(await f.text());
    if (!r.ok) { setMensaje({ tipo: 'error', texto: t(`importar.${r.error}`, { version: r.version ?? '' }) }); return; }
    const id = importar(r.proyecto, (n) => t('importar.copia', { nombre: n || t('inicio.sinNombre') }));
    setMensaje({ tipo: 'exito', texto: t('inicio.importadoOk', { nombre: r.proyecto.nombre || t('inicio.sinNombre') }) });
    navegar(`/p/${id}/diagnostico`);
  }

  return (
    <div className="space-y-8">
      <section className="max-w-3xl">
        <Titulo>{t('app.nombre')}</Titulo>
        <p className="mt-3 text-lg">{t('inicio.bienvenida')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <BotonLink to="/nuevo" variante="primario"><IconoMas /> {t('inicio.nuevaMarca')}</BotonLink>
          <Boton onClick={() => archivo.current?.click()}><IconoSubir /> {t('inicio.importar')}</Boton>
          <input ref={archivo} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={alImportar} />
        </div>
        {mensaje && <div className="mt-4"><Aviso tipo={mensaje.tipo} rol={mensaje.tipo === 'error' ? 'alert' : 'status'}>{mensaje.texto}</Aviso></div>}
      </section>

      <section aria-labelledby="titulo-proyectos">
        <Subtitulo id="titulo-proyectos">{t('inicio.proyectos')}</Subtitulo>
        <p className="mt-1 text-texto-suave">{t('inicio.datosLocales')}</p>
        {lista.length === 0 ? (
          <p className="mt-4">{t('inicio.sinProyectos')}</p>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lista.map((p) => {
              const avance = calcularAvance(p, PREGUNTAS);
              const nicho = nichoPorId.get(p.nicho);
              const nombre = p.nombre || t('inicio.sinNombre');
              return (
                <Tarjeta as="li" key={p.id} className="flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <NichoIcono nicho={p.nicho} className="shrink-0 text-acento" />
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold leading-snug">{nombre}</h3>
                      <p className="text-texto-suave">{nicho?.nombreCorto ?? t('inicio.sinNicho')} · {t(`modo.${p.duracion}`)}</p>
                    </div>
                  </div>
                  <p>{t('inicio.avance', { respondidas: avance.respondidas, total: avance.total })}</p>
                  <p className="text-texto-suave">{t('inicio.actualizado', { fecha: fecha(p.actualizado) })}</p>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <BotonLink to={`/p/${p.id}/preguntas`} variante="primario" aria-label={t('inicio.abrirNombre', { nombre })}>{t('inicio.abrir')}</BotonLink>
                    <Boton onClick={() => descargarProyecto(p)}><IconoDescargar /> {t('inicio.exportar')}</Boton>
                    <Boton variante="peligro" aria-label={t('inicio.eliminarNombre', { nombre })} aria-expanded={porEliminar === p.id}
                      onClick={() => setPorEliminar(porEliminar === p.id ? null : p.id)}>
                      <IconoBasura /> {t('inicio.eliminar')}
                    </Boton>
                  </div>
                  {porEliminar === p.id && (
                    <Aviso tipo="aviso" rol="alert">
                      <p>{t('inicio.confirmarEliminar', { nombre })}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Boton variante="peligro" onClick={() => { eliminar(p.id); setPorEliminar(null); }}>{t('inicio.confirmarSi')}</Boton>
                        <Boton autoFocus onClick={() => setPorEliminar(null)}>{t('inicio.cancelar')}</Boton>
                      </div>
                    </Aviso>
                  )}
                </Tarjeta>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
