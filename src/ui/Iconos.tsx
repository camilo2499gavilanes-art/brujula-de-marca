// Íconos SVG propios (sin dependencias). Son decorativos: el texto siempre acompaña.
import type { SVGProps } from 'react';

const base = (d: React.ReactNode) => function Icono(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      {d}
    </svg>
  );
};

export const IconoCheck = base(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconoAlerta = base(<><path d="M12 3l9.5 17h-19z" /><path d="M12 10v4.5M12 17.5v.01" /></>);
export const IconoInfo = base(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></>);
export const IconoError = base(<><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></>);
export const IconoFlechaIzq = base(<path d="M15 5l-7 7 7 7" />);
export const IconoFlechaDer = base(<path d="M9 5l7 7-7 7" />);
export const IconoArriba = base(<path d="M6 15l6-6 6 6" />);
export const IconoAbajo = base(<path d="M6 9l6 6 6-6" />);
export const IconoCerrar = base(<path d="M6 6l12 12M18 6L6 18" />);
export const IconoMas = base(<path d="M12 5v14M5 12h14" />);
export const IconoDescargar = base(<><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 20h14" /></>);
export const IconoSubir = base(<><path d="M12 15V4M7 9l5-5 5 5" /><path d="M5 20h14" /></>);
export const IconoSol = base(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const IconoLuna = base(<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />);
export const IconoSistema = base(<><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>);
export const IconoBasura = base(<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>);
export const IconoAjustes = base(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></>);
export const IconoBrujula = base(<><circle cx="12" cy="12" r="9.5" /><path d="M12 4.5l2.6 7.5L12 19.5 9.4 12z" fill="currentColor" stroke="none" /></>);
