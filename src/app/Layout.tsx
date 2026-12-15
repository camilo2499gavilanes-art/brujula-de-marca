import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { TratoContexto, useT } from './contexto';
import { useApp, useHidratado, type Tema } from '../store/store';
import { useEstadoGuardado } from '../store/almacenamiento';
import { Aviso } from '../ui/componentes';
import { IconoBrujula, IconoLuna, IconoSistema, IconoSol } from '../ui/Iconos';

const SIGUIENTE_TEMA: Record<Tema, Tema> = { sistema: 'claro', claro: 'oscuro', oscuro: 'sistema' };
const ICONO_TEMA = { sistema: IconoSistema, claro: IconoSol, oscuro: IconoLuna };

function useTemaAplicado(tema: Tema) {
  useEffect(() => {
    const consulta = window.matchMedia?.('(prefers-color-scheme: dark)');
    const aplicar = () => {
      const oscuro = tema === 'oscuro' || (tema === 'sistema' && !!consulta?.matches);
      document.documentElement.classList.toggle('dark', oscuro);
    };
    aplicar();
    consulta?.addEventListener?.('change', aplicar);
    return () => consulta?.removeEventListener?.('change', aplicar);
  }, [tema]);
}

function Encabezado({ cliente }: { cliente: boolean }) {
  const t = useT();
  const tema = useApp((s) => s.ajustes.tema);
  const cambiarAjustes = useApp((s) => s.cambiarAjustes);
  const Icono = ICONO_TEMA[tema];
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-11 items-center rounded-lg px-3 font-medium no-underline ${isActive ? 'bg-acento-suave text-texto' : 'text-texto hover:bg-superficie-2'}`;
  return (
    <header className="border-b border-borde-suave bg-superficie">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        {cliente ? (
          <span className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
            <IconoBrujula className="text-acento" width="1.5em" height="1.5em" />
            {t('app.nombre')}
          </span>
        ) : (
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-texto no-underline hover:text-texto">
            <IconoBrujula className="text-acento" width="1.5em" height="1.5em" />
            {t('app.nombre')}
          </Link>
        )}
        <nav aria-label={t('app.nombre')} className="flex items-center gap-1">
          {/* El cliente que abre un enlace solo ve sus preguntas: sin la biblioteca del consultor ni sus ajustes. */}
          {!cliente && <NavLink to="/" end className={enlace}>{t('app.proyectos')}</NavLink>}
          {!cliente && <NavLink to="/ajustes" className={enlace}>{t('app.ajustes')}</NavLink>}
          <button type="button" onClick={() => cambiarAjustes({ tema: SIGUIENTE_TEMA[tema] })}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-texto hover:bg-superficie-2"
            aria-label={`${t('app.tema')}. ${t(`app.temaActual.${tema}`)}`} title={t(`app.temaActual.${tema}`)}>
            <Icono />
          </button>
        </nav>
      </div>
    </header>
  );
}

export function Layout() {
  const ajustes = useApp((s) => s.ajustes);
  const guardadoDisponible = useEstadoGuardado((s) => s.disponible);
  const { pathname } = useLocation();
  useTemaAplicado(ajustes.tema);

  // Al cambiar de pantalla, el foco va al título principal (lectores de pantalla y teclado) y la vista vuelve arriba.
  // En la primera carga no se mueve el foco: la persona aún no ha hecho nada y el lector empieza por arriba.
  const primeraCarga = useRef(true);
  useEffect(() => {
    if (primeraCarga.current) { primeraCarga.current = false; return; }
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <TratoContexto.Provider value={ajustes.tratoPorDefecto}>
      <AvisoYContenido guardadoDisponible={guardadoDisponible} cliente={/^\/(cliente|c)\//.test(pathname)} />
    </TratoContexto.Provider>
  );
}

function AvisoYContenido({ guardadoDisponible, cliente }: { guardadoDisponible: boolean; cliente: boolean }) {
  const t = useT();
  // Los proyectos se leen de IndexedDB, que responde después del primer dibujo: hasta entonces no se muestra
  // ninguna pantalla, para no decir «no hay proyectos» ni «no encontramos ese proyecto» antes de tiempo.
  const hidratado = useHidratado();
  return (
    <>
      <a href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus(); }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-superficie focus:p-3">
        {t('app.saltar')}
      </a>
      <Encabezado cliente={cliente} />
      {!guardadoDisponible && (
        <div className="mx-auto max-w-6xl px-4 pt-4"><Aviso tipo="aviso" rol="alert">{t('app.guardadoNoDisponible')}</Aviso></div>
      )}
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-16 pt-6 outline-none">
        {hidratado ? <Outlet /> : <p role="status" className="text-texto-suave">{t('app.cargando')}</p>}
      </main>
    </>
  );
}
