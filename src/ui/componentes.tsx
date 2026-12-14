// Piezas de interfaz compartidas. Áreas táctiles de 44 px y texto de 16 px como mínimo.
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { IconoAlerta, IconoCheck, IconoError, IconoInfo } from './Iconos';
import { nombreDeColor, textoSobre } from '../engine/colorUtil';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';
const VARIANTES: Record<Variante, string> = {
  primario: 'bg-acento text-sobre-acento hover:bg-acento-hover border border-transparent',
  secundario: 'bg-superficie text-texto border border-borde-fuerte hover:bg-superficie-2',
  fantasma: 'bg-transparent text-acento hover:bg-acento-suave border border-transparent',
  peligro: 'bg-superficie text-error border border-error hover:bg-error-suave',
};
export const claseBoton = (v: Variante = 'secundario', extra = '') =>
  `inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-medium no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES[v]} ${extra}`;

export function Boton({ variante = 'secundario', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return <button type="button" className={claseBoton(variante, className)} {...props} />;
}

export function BotonLink({ variante = 'secundario', className = '', ...props }: LinkProps & { variante?: Variante }) {
  return <Link className={claseBoton(variante, className) + ' hover:text-inherit'} {...props} />;
}

export function Tarjeta({ children, className = '', as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' | 'li' }) {
  return <Tag className={`rounded-xl border border-borde-suave bg-superficie p-4 sm:p-5 ${className}`}>{children}</Tag>;
}

type TipoAviso = 'info' | 'aviso' | 'error' | 'exito';
const ESTILO_AVISO: Record<TipoAviso, string> = {
  info: 'bg-acento-suave text-texto border-acento',
  aviso: 'bg-aviso-suave text-texto border-aviso',
  error: 'bg-error-suave text-texto border-error',
  exito: 'bg-acento-suave text-texto border-exito',
};
const ICONO_AVISO = { info: IconoInfo, aviso: IconoAlerta, error: IconoError, exito: IconoCheck };
const COLOR_ICONO: Record<TipoAviso, string> = { info: 'text-acento', aviso: 'text-aviso', error: 'text-error', exito: 'text-exito' };

/** Aviso con ícono y texto: el color nunca va solo. */
export function Aviso({ tipo = 'info', children, rol, id }: { tipo?: TipoAviso; children: ReactNode; rol?: 'alert' | 'status'; id?: string }) {
  const Icono = ICONO_AVISO[tipo];
  return (
    <div id={id} role={rol} className={`flex items-start gap-3 rounded-lg border-l-4 px-4 py-3 ${ESTILO_AVISO[tipo]}`}>
      <Icono className={`mt-0.5 shrink-0 ${COLOR_ICONO[tipo]}`} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Muestra de color: siempre con nombre y HEX. */
export function Muestra({ hex, children, tamano = 'md' }: { hex: string; children?: ReactNode; tamano?: 'sm' | 'md' }) {
  const lado = tamano === 'sm' ? 'h-6 w-6' : 'h-10 w-10';
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`${lado} shrink-0 rounded-md border border-borde-fuerte`} style={{ backgroundColor: hex }} aria-hidden="true" />
      <span><span className="font-medium">{nombreDeColor(hex)}</span> <span className="font-mono text-texto-suave">{hex}</span>{children}</span>
    </span>
  );
}

/** Bloque de color grande con su texto legible encima (para vistas previas). */
export function BloqueColor({ hex, etiqueta }: { hex: string; etiqueta?: string }) {
  return (
    <span className="inline-flex min-h-11 items-center rounded-md px-3 font-mono" style={{ backgroundColor: hex, color: textoSobre(hex) }}>
      {etiqueta ?? hex}
    </span>
  );
}

export function Titulo({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return <h1 id={id} tabIndex={-1} className={`text-2xl font-semibold leading-tight tracking-tight sm:text-3xl ${className}`}>{children}</h1>;
}

export function Subtitulo({ children, id, className = '' }: { children: ReactNode; id?: string; className?: string }) {
  return <h2 id={id} className={`text-xl font-semibold leading-snug ${className}`}>{children}</h2>;
}

/** Barra horizontal con número visible (no depende solo del color). */
export function Barra({ valor, etiqueta, sufijo }: { valor: number; etiqueta: string; sufijo?: ReactNode }) {
  const v = Math.round(valor);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span>{etiqueta}{sufijo}</span>
        <span className="font-semibold tabular-nums">{v}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-superficie-2" role="presentation">
        <div className="h-full rounded-full bg-acento" style={{ width: `${Math.max(2, Math.min(100, v))}%` }} />
      </div>
    </div>
  );
}
