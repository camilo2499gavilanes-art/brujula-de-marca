// Ideas de nombre con IA (A1 «Todavía no tiene nombre»): solo aparece con la IA encendida y sin nombre.
// La app no inventa nombres con plantillas; al usar una idea se guarda como respuesta de A1.
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { KIT } from '../../data';
import { iaDe, useApp } from '../../store/store';
import { Boton, Tarjeta } from '../../ui/componentes';
import { PanelIA } from './PanelIA';

export function IdeasDeNombre() {
  const t = useT();
  const { proyecto } = useProyecto();
  const activa = useApp((s) => iaDe(s.ajustes).activa);
  const responder = useApp((s) => s.responder);
  const [abierto, setAbierto] = useState(false);
  const [usado, setUsado] = useState('');
  const boton = useRef<HTMLButtonElement>(null);
  const confirmacion = useRef<HTMLParagraphElement>(null);
  const idTitulo = useId();

  // Se queda a la vista después de usar una idea, para confirmar el nombre guardado.
  if (!activa || (proyecto.nombre && !usado)) return null;
  const nombre = t('ia.nombres.titulo');
  const cerrar = () => { setAbierto(false); requestAnimationFrame(() => boton.current?.focus()); };

  return (
    <Tarjeta as="li" className="md:col-span-2">
      <section aria-labelledby={idTitulo} data-ideas-nombre>
        <h3 id={idTitulo} className="text-lg font-semibold">{nombre}</h3>
        {usado ? (
          <p ref={confirmacion} tabIndex={-1} role="status" className="mt-2">
            {t('ia.nombres.usado', { nombre: usado })}{' '}
            <Link to={`/p/${proyecto.id}/configuracion`} className="inline-block py-2">{t('ia.nombres.irConfiguracion')}</Link>
          </p>
        ) : (
          <>
            <p className="mt-2">{t('ia.nombres.intro')}</p>
            <p className="mt-1 text-texto-suave">
              {t('ia.nombres.antesDeUsar')}{' '}
              <a href={KIT.registroMarca.url} target="_blank" rel="noreferrer" className="inline-block py-2">{KIT.registroMarca.texto}</a>
            </p>
            {!abierto && <Boton ref={boton} className="mt-2" onClick={() => setAbierto(true)}>{t('ia.nombres.proponer')}</Boton>}
            {abierto && (
              <PanelIA claveTexto="nombre" nombre={nombre} plantilla=""
                alUsar={(propuesta) => { responder(proyecto.id, 'A1', { texto: propuesta, sinNombre: false }); setUsado(propuesta); requestAnimationFrame(() => confirmacion.current?.focus()); }}
                alCerrar={(guardado) => { if (!guardado) cerrar(); }} />
            )}
          </>
        )}
      </section>
    </Tarjeta>
  );
}
