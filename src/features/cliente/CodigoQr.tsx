// Código QR en SVG con uqr (MIT, sin dependencias). Siempre negro sobre blanco, también en modo oscuro: así lo leen las cámaras.
import { useMemo } from 'react';
import { encode } from 'uqr';

export function CodigoQr({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const qr = useMemo(() => encode(texto, { ecc: 'M', border: 3 }), [texto]);
  const camino = useMemo(
    () => qr.data.flatMap((fila, y) => fila.map((negro, x) => (negro ? `M${x} ${y}h1v1h-1z` : ''))).join(''),
    [qr],
  );
  return (
    <svg role="img" aria-label={etiqueta} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges"
      className="h-auto w-full max-w-72 rounded-lg border border-borde-suave">
      <rect width={qr.size} height={qr.size} fill="#FFFFFF" />
      <path d={camino} fill="#000000" />
    </svg>
  );
}
