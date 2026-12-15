import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useParams } from 'react-router';
import { ProyectoContexto, TratoContexto, useT } from './contexto';
import { useApp } from '../store/store';
import { useAnalisis } from '../store/useAnalisis';
import { nichoPorId } from '../data';
import { BotonLink, Titulo } from '../ui/componentes';
import type { ProyectoGuardado } from '../types';

const PASOS: { ruta: string; clave: string }[] = [
  { ruta: 'configuracion', clave: 'pasos.configuracion' },
  { ruta: 'preguntas', clave: 'pasos.preguntas' },
  { ruta: 'diagnostico', clave: 'pasos.diagnostico' },
  { ruta: 'color', clave: 'pasos.color' },
  { ruta: 'tipografia', clave: 'pasos.tipografia' },
  { ruta: 'kit', clave: 'pasos.kit' },
  { ruta: 'exportar', clave: 'pasos.exportar' },
];

export function ProyectoLayout() {
  const { id = '' } = useParams();
  const proyecto = useApp((s) => s.proyectos[id]);
  if (!proyecto) return <NoEncontrado />;
  return (
    <TratoContexto.Provider value={proyecto.tratoInterfaz}>
      <ConProyecto proyecto={proyecto} />
    </TratoContexto.Provider>
  );
}

function ConProyecto({ proyecto }: { proyecto: ProyectoGuardado }) {
  const analisis = useAnalisis(proyecto);
  const t = useT();
  const actualizar = useApp((s) => s.actualizarProyecto);
  const nicho = nichoPorId.get(proyecto.nicho);
  const estudio = proyecto.modo === 'estudio';
  // En pantallas angostas la barra de pasos se desplaza de lado: se lleva el paso activo a la vista.
  const barra = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const nav = barra.current, activo = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && activo) nav.scrollLeft += activo.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16;
  }, [pathname]);
  return (
    <ProyectoContexto.Provider value={{ proyecto, analisis }}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="m-0">
          <span className="text-lg font-semibold">{proyecto.nombre || t('inicio.sinNombre')}</span>
          <span className="text-texto-suave"> · {nicho?.nombreCorto ?? t('inicio.sinNicho')} · {t(`modo.${proyecto.modo}`)} · {t(`modo.${proyecto.duracion}`)}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <NavLink to="cliente" className={({ isActive }) => `inline-flex min-h-11 items-center rounded-lg border px-3 font-medium no-underline ${isActive ? 'border-acento bg-acento-suave text-texto' : 'border-borde-fuerte bg-superficie text-texto hover:bg-superficie-2'}`}>
            {t('enlaceCliente.boton')}
          </NavLink>
          <button type="button" className="inline-flex min-h-11 items-center rounded-lg border border-borde-fuerte bg-superficie px-3 font-medium hover:bg-superficie-2"
            aria-pressed={estudio} onClick={() => actualizar(proyecto.id, { modo: estudio ? 'guiado' : 'estudio' })}>
            {t(estudio ? 'modo.cambiarAGuiado' : 'modo.cambiarAEstudio')}
          </button>
        </div>
      </div>
      <nav ref={barra} aria-label={t('pasos.navegacion')} className="-mx-4 mb-8 overflow-x-auto px-4">
        <ol className="flex min-w-max gap-1 border-b border-borde-suave">
          {PASOS.map((p, i) => (
            <li key={p.ruta}>
              <NavLink to={p.ruta} className={({ isActive }) =>
                `inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 no-underline ${isActive ? 'border-acento font-semibold text-texto' : 'border-transparent text-texto-suave hover:text-texto'}`}>
                <span aria-hidden="true" className="tabular-nums">{i + 1}.</span> {t(p.clave)}
              </NavLink>
            </li>
          ))}
        </ol>
      </nav>
      <Outlet />
    </ProyectoContexto.Provider>
  );
}

export function NoEncontrado() {
  const t = useT();
  return (
    <div className="max-w-xl">
      <Titulo>{t('app.nombre')}</Titulo>
      <p className="mt-4">{t('app.noEncontrado')}</p>
      <BotonLink to="/" variante="primario" className="mt-4">{t('app.volverInicio')}</BotonLink>
    </div>
  );
}
