// Un texto de marca: se lee, se copia, se reescribe y se puede volver al sugerido. Siempre dice de dónde sale.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useProyecto, useT } from '../../app/contexto';
import { preguntaPorId } from '../../data';
import { idsSupuestos } from '../../engine/defaults';
import { useApp } from '../../store/store';
import { Aviso, Boton, Tarjeta } from '../../ui/componentes';
import type { TextoMarca } from '../../types';
import { Razones } from '../color-lab/Propuestas';
import { rutaAjuste } from '../diagnosis/Origen';

export function TextoEditable({ texto, nombre, encabezado, mostrarTexto = true, extra, className = '' }: {
  texto: TextoMarca;
  /** Nombre del texto para títulos y lectores de pantalla ("Bio de Instagram"). */
  nombre: string;
  /** Reemplaza al título (p. ej. el botón de radio de un eslogan). */
  encabezado?: ReactNode;
  mostrarTexto?: boolean;
  extra?: (texto: string) => ReactNode;
  className?: string;
}) {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const editar = useApp((s) => s.editarTexto);
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(texto.texto);
  const [copiado, setCopiado] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const botonEditar = useRef<HTMLButtonElement>(null);
  const idCampo = useId();

  useEffect(() => { if (editando) campo.current?.focus(); }, [editando]);
  useEffect(() => { if (!copiado) return; const id = setTimeout(() => setCopiado(false), 2500); return () => clearTimeout(id); }, [copiado]);

  const abrir = () => { setBorrador(texto.texto); setEditando(true); };
  const cerrar = () => { setEditando(false); requestAnimationFrame(() => botonEditar.current?.focus()); };
  const guardar = () => {
    const limpio = borrador.trim();
    editar(proyecto.id, texto.clave, limpio === texto.sugerido ? null : limpio);
    cerrar();
  };
  const copiar = () => {
    navigator.clipboard?.writeText(texto.texto).then(() => setCopiado(true), () => setCopiado(false));
  };

  return (
    <Tarjeta as="li" className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        {encabezado ?? <h3 className="text-lg font-semibold">{nombre}</h3>}
        {texto.editado && <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-texto-suave">{t('verbal.editado')}</span>}
      </div>

      {editando ? (
        <div className="mt-2">
          <label htmlFor={idCampo} className="sr-only">{t('verbal.campoAria', { nombre })}</label>
          <textarea id={idCampo} ref={campo} value={borrador} onChange={(e) => setBorrador(e.target.value)} rows={Math.min(10, Math.max(3, Math.ceil(borrador.length / 60)))}
            onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}
            className="w-full rounded-lg border border-borde-fuerte bg-superficie p-3" />
          {extra?.(borrador)}
          <div className="mt-2 flex flex-wrap gap-2">
            <Boton variante="primario" onClick={guardar}>{t('verbal.guardar')}</Boton>
            <Boton onClick={cerrar}>{t('verbal.cancelar')}</Boton>
          </div>
        </div>
      ) : (
        <>
          {mostrarTexto && (texto.texto
            ? <p lang="es" className="mt-2 whitespace-pre-line text-lg">{texto.texto}</p>
            : <div className="mt-2"><Aviso>{t('verbal.vacio')}</Aviso></div>)}
          {texto.texto && extra?.(texto.texto)}
          <div className="mt-2 flex flex-wrap gap-2">
            <Boton ref={botonEditar} onClick={abrir}>{t('verbal.editar')}<span className="sr-only"> «{nombre}»</span></Boton>
            {texto.texto && (
              <Boton onClick={copiar}>{t('verbal.copiar')}<span className="sr-only"> «{nombre}»</span></Boton>
            )}
            {texto.editado && (
              <Boton variante="fantasma" onClick={() => { editar(proyecto.id, texto.clave, null); botonEditar.current?.focus(); }}>{t('verbal.restablecer')}</Boton>
            )}
            <span role="status" className="inline-flex min-h-11 items-center text-exito">{copiado ? t('verbal.copiado') : ''}</span>
          </div>
        </>
      )}

      {texto.faltan.length > 0 && (
        <div className="mt-3">
          <p>{t('verbal.faltan')}</p>
          <ul className="list-disc pl-5">
            {texto.faltan.map((id) => (
              <li key={id}><Link to={rutaAjuste(proyecto.id, id, 'tipografia')} className="inline-block py-2">{id} · {preguntaPorId.get(id)?.titulo}</Link></li>
            ))}
          </ul>
        </div>
      )}
      {texto.razones.length > 0 && <Razones razones={texto.razones} supuestas={idsSupuestos(analisis.efectivas)} volver="tipografia" />}
    </Tarjeta>
  );
}
