// Radar de personalidad en SVG propio. Las etiquetas van en HTML encima, así nunca bajan de 16 px.
import type { Dimension } from '../../types';

export function Radar({ valores, nombres, etiqueta }: { valores: { id: Dimension; valor: number }[]; nombres: Record<string, string>; etiqueta: string }) {
  const n = valores.length;
  const c = 50, r = 34; // coordenadas en % del lienzo cuadrado
  const punto = (i: number, escala: number) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [c + Math.cos(ang) * r * escala, c + Math.sin(ang) * r * escala] as const;
  };
  const poligono = (escalas: number[]) => escalas.map((e, i) => punto(i, e).join(',')).join(' ');
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[26rem]" role="img" aria-label={etiqueta}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((e) => (
          <polygon key={e} points={poligono(valores.map(() => e))} fill="none" stroke="var(--borde-suave)" strokeWidth={e === 0.5 ? 0.6 : 0.3} strokeDasharray={e === 0.5 ? '1.2 1' : undefined} />
        ))}
        {valores.map((_, i) => { const [x, y] = punto(i, 1); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--borde-suave)" strokeWidth="0.3" />; })}
        <polygon points={poligono(valores.map((v) => Math.max(0.02, v.valor / 100)))} fill="var(--acento)" fillOpacity="0.22" stroke="var(--acento)" strokeWidth="0.8" strokeLinejoin="round" />
        {valores.map((v, i) => { const [x, y] = punto(i, Math.max(0.02, v.valor / 100)); return <circle key={v.id} cx={x} cy={y} r="1.4" fill="var(--acento)" />; })}
      </svg>
      {valores.map((v, i) => {
        const [x, y] = punto(i, 1.27);
        return (
          <span key={v.id} aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center leading-tight" style={{ left: `${x}%`, top: `${y}%` }}>
            <span className="block font-medium">{nombres[v.id]}</span>
            <span className="block font-semibold tabular-nums">{Math.round(v.valor)}</span>
          </span>
        );
      })}
    </div>
  );
}
