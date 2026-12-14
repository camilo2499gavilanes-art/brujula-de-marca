// Ilustraciones simples de cada nicho, dibujadas con SVG (sin fotos externas).
const TRAZOS: Record<string, React.ReactNode> = {
  restaurantes: <><circle cx="14" cy="13" r="6" /><path d="M4 3v6m-1.5-6v4.5a1.5 1.5 0 003 0V3M4 9v12M21 3c-1.5 1-2 3-2 5s.8 3 2 3m0-8v18" /></>,
  alimentos_empacados: <><path d="M5 8h14l-1.2 13H6.2z" /><path d="M9 8V6a3 3 0 016 0v2M9.5 13.5h5" /></>,
  salud_bienestar: <><path d="M12 20s-7.5-4.6-7.5-10.2A4 4 0 0112 7.4a4 4 0 017.5 2.4C19.5 15.4 12 20 12 20z" /><path d="M12 10.5v5M9.5 13h5" /></>,
  deporte_fitness: <><path d="M3 15c3 0 4-5 9-5s6 5 9 5" /><circle cx="7" cy="18.5" r="2" /><circle cx="17" cy="18.5" r="2" /><path d="M8 7l2-3h4" /></>,
  belleza_estetica: <><circle cx="6" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M8.6 7.6L20 18M8.6 16.4L20 6" /></>,
  moda: <><path d="M12 7a2 2 0 112-2" /><path d="M12 7v2l9 6.5H3L12 9" /></>,
  tecnologia: <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M8 20.5h8M9.5 8.5l-2 2 2 2M14.5 8.5l2 2-2 2" /></>,
  servicios_profesionales: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18" /></>,
  educacion_infancia: <><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /><path d="M8.5 3.5l4 6.5h-8z" /></>,
  arte_cultura: <><path d="M12 3a9 9 0 100 18c1 0 1.6-.8 1.6-1.6 0-1-.9-1.4-.9-2.3 0-.8.7-1.3 1.5-1.3H17a4 4 0 004-4C21 6.8 17 3 12 3z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></>,
  turismo_eventos: <><path d="M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0113 0c0 5.3-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
  agro_natural: <><path d="M5 19C5 11 11 5 19.5 4.5 19 13 13 19 5 19z" /><path d="M5 19l8.5-8.5" /></>,
  hogar_oficios: <><path d="M3 11l9-7 9 7" /><path d="M5 9.5V20h14V9.5M10 20v-6h4v6" /></>,
  mascotas: <><circle cx="6.5" cy="10" r="1.8" /><circle cx="10" cy="6.3" r="1.8" /><circle cx="14" cy="6.3" r="1.8" /><circle cx="17.5" cy="10" r="1.8" /><path d="M12 11.5c-3 0-5 3.2-5 5.3A2 2 0 009 19c1 0 2-.6 3-.6s2 .6 3 .6a2 2 0 002-2.2c0-2.1-2-5.3-5-5.3z" /></>,
  social_publico: <><circle cx="8" cy="8" r="3" /><circle cx="16.5" cy="8.5" r="2.5" /><path d="M2.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M14 14.8c3.2-.6 7 1.2 7 5.2" /></>,
};

export function NichoIcono({ nicho, className = '' }: { nicho: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}>
      {TRAZOS[nicho] ?? <circle cx="12" cy="12" r="8" />}
    </svg>
  );
}
