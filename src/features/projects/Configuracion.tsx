import { useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { TratoContexto, useT } from '../../app/contexto';
import { useApp, type DatosNuevoProyecto } from '../../store/store';
import { NICHOS, preguntaPorId } from '../../data';
import { valorDe } from '../../engine/recorrido';
import { Aviso, Boton, Titulo } from '../../ui/componentes';
import { NichoIcono } from './NichoIcono';
import type { Duracion, Modo, ValorNombre } from '../../types';

const tarjetaRadio = 'flex cursor-pointer gap-3 rounded-xl border border-borde-fuerte bg-superficie p-4 has-checked:border-acento has-checked:bg-acento-suave has-checked:ring-2 has-checked:ring-acento has-focus-visible:outline-3 has-focus-visible:outline-acento';

function Grupo({ leyenda, ayuda, children, id }: { leyenda: string; ayuda?: string; children: ReactNode; id: string }) {
  return (
    <fieldset aria-describedby={ayuda ? `${id}-ayuda` : undefined}>
      <legend className="text-lg font-semibold">{leyenda}</legend>
      {ayuda && <p id={`${id}-ayuda`} className="mt-1 text-texto-suave">{ayuda}</p>}
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

export function Configuracion() {
  const { id } = useParams();
  const proyecto = useApp((s) => (id ? s.proyectos[id] : undefined));
  const tratoDefecto = useApp((s) => s.ajustes.tratoPorDefecto);
  const crear = useApp((s) => s.crearProyecto);
  const configurar = useApp((s) => s.configurarProyecto);
  const navegar = useNavigate();

  const nombreGuardado = proyecto ? (valorDe(proyecto.respuestas, 'A1') as ValorNombre | undefined) : undefined;
  const [datos, setDatos] = useState<DatosNuevoProyecto>(() => ({
    nombre: proyecto?.nombre ?? '',
    sinNombre: nombreGuardado?.sinNombre ?? false,
    nicho: proyecto?.nicho ?? '',
    etapa: proyecto ? (valorDe(proyecto.respuestas, 'A3') as string | undefined) : undefined,
    modo: proyecto?.modo ?? 'guiado',
    duracion: proyecto?.duracion ?? 'expres',
    tratoInterfaz: proyecto?.tratoInterfaz ?? tratoDefecto,
  }));
  const [error, setError] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const cambiar = (c: Partial<DatosNuevoProyecto>) => { setDatos((d) => ({ ...d, ...c })); setGuardado(false); };

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!datos.nicho) { setError(true); document.getElementById('grupo-nicho')?.querySelector('input')?.focus(); return; }
    if (proyecto) { configurar(proyecto.id, datos); setGuardado(true); return; }
    const nuevo = crear(datos);
    navegar(`/p/${nuevo}/preguntas`);
  }

  // La vista previa del formulario usa el trato que se está eligiendo.
  return (
    <TratoContexto.Provider value={datos.tratoInterfaz}>
      <Formulario datos={datos} cambiar={cambiar} enviar={enviar} error={error && !datos.nicho} guardado={guardado} editando={!!proyecto} />
    </TratoContexto.Provider>
  );
}

function Formulario({ datos, cambiar, enviar, error, guardado, editando }: {
  datos: DatosNuevoProyecto; cambiar: (c: Partial<DatosNuevoProyecto>) => void; enviar: (e: React.FormEvent) => void; error: boolean; guardado: boolean; editando: boolean;
}) {
  const t = useT();
  const etapas = preguntaPorId.get('A3')?.opciones ?? [];
  return (
    <form onSubmit={enviar} noValidate className="max-w-4xl space-y-10">
      <div>
        <Titulo>{t(editando ? 'configuracion.tituloEditar' : 'configuracion.tituloNueva')}</Titulo>
        <p className="mt-2 text-texto-suave">{t('configuracion.intro')}</p>
      </div>

      <div>
        <label htmlFor="nombre" className="block text-lg font-semibold">{t('configuracion.nombre')}</label>
        <input id="nombre" className="mt-2 min-h-11 w-full max-w-md rounded-lg border border-borde-fuerte bg-superficie px-3 disabled:opacity-60"
          value={datos.nombre} disabled={datos.sinNombre} onChange={(e) => cambiar({ nombre: e.target.value })} autoComplete="off" />
        <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-[var(--acento)]" checked={datos.sinNombre} onChange={(e) => cambiar({ sinNombre: e.target.checked })} />
          {t('configuracion.sinNombre')}
        </label>
      </div>

      <div id="grupo-nicho">
        <Grupo id="nicho" leyenda={t('configuracion.nicho')} ayuda={t('configuracion.nichoAyuda')}>
          {error && <div className="mb-3"><Aviso tipo="error" rol="alert">{t('configuracion.faltaNicho')}</Aviso></div>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {NICHOS.map((n) => (
              <label key={n.id} className={tarjetaRadio}>
                <input type="radio" name="nicho" value={n.id} className="sr-only" checked={datos.nicho === n.id} onChange={() => cambiar({ nicho: n.id })} />
                <NichoIcono nicho={n.id} className="shrink-0 text-acento" />
                <span><span className="block font-semibold">{n.nombreCorto}</span><span className="block text-texto-suave">{n.nombre}</span></span>
              </label>
            ))}
          </div>
        </Grupo>
      </div>

      <Grupo id="etapa" leyenda={t('configuracion.etapa')}>
        <div className="flex flex-wrap gap-2">
          {etapas.map((o) => (
            <label key={o.id} className={tarjetaRadio + ' min-h-11 items-center py-2'}>
              <input type="radio" name="etapa" className="sr-only" checked={datos.etapa === o.id} onChange={() => cambiar({ etapa: o.id })} />
              {o.etiqueta}
            </label>
          ))}
        </div>
      </Grupo>

      <div className="grid gap-8 md:grid-cols-2">
        <Grupo id="modo" leyenda={t('configuracion.modo')}>
          <div className="grid gap-2">
            {([['guiado', 'modo.guiado', 'configuracion.modoGuiadoDesc'], ['estudio', 'modo.estudio', 'configuracion.modoEstudioDesc']] as [Modo, string, string][]).map(([v, k, d]) => (
              <label key={v} className={tarjetaRadio}>
                <input type="radio" name="modo" className="sr-only" checked={datos.modo === v} onChange={() => cambiar({ modo: v })} />
                <span><span className="block font-semibold">{t(k)}</span><span className="block text-texto-suave">{t(d)}</span></span>
              </label>
            ))}
          </div>
        </Grupo>
        <Grupo id="duracion" leyenda={t('configuracion.duracion')}>
          <div className="grid gap-2">
            {([['expres', 'modo.expres', 'configuracion.expresDesc'], ['completo', 'modo.completo', 'configuracion.completoDesc']] as [Duracion, string, string][]).map(([v, k, d]) => (
              <label key={v} className={tarjetaRadio}>
                <input type="radio" name="duracion" className="sr-only" checked={datos.duracion === v} onChange={() => cambiar({ duracion: v })} />
                <span><span className="block font-semibold">{t(k)}</span><span className="block text-texto-suave">{t(d)}</span></span>
              </label>
            ))}
          </div>
        </Grupo>
      </div>

      <Grupo id="trato" leyenda={t('configuracion.trato')}>
        <div className="flex flex-wrap gap-2">
          {(['tu', 'usted'] as const).map((v) => (
            <label key={v} className={tarjetaRadio + ' min-h-11 items-center py-2'}>
              <input type="radio" name="trato" className="sr-only" checked={datos.tratoInterfaz === v} onChange={() => cambiar({ tratoInterfaz: v })} />
              {t(v === 'tu' ? 'configuracion.tratoTu' : 'configuracion.tratoUsted')}
            </label>
          ))}
        </div>
      </Grupo>

      <div className="flex flex-wrap items-center gap-4">
        <Boton type="submit" variante="primario">{t(editando ? 'configuracion.guardar' : 'configuracion.empezar')}</Boton>
        <p role="status" className="text-exito">{guardado ? t('configuracion.guardado') : ''}</p>
      </div>
    </form>
  );
}
