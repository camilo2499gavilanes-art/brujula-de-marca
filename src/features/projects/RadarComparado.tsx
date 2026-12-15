// Radar con 2 o 3 marcas superpuestas. Cada marca se distingue por color, tipo de línea y forma del punto,
// para que no dependa solo del color. Las etiquetas van en HTML (16 px o más) y los valores, en la tabla de al lado.

export const ESTILOS_SERIE = [
  { color: 'var(--acento)', guiones: undefined, forma: 'circulo' },
  { color: 'var(--texto)', guiones: '5 3', forma: 'cuadrado' },
  { color: 'var(--aviso)', guiones: '1 3', forma: 'triangulo' },
] as const;

interface Serie { nombre: string; valores: Record<string, number> }

export function RadarComparado({ ejes, series, etiqueta }: { ejes: { id: string; nombre: string }[]; series: Serie[]; etiqueta: string }) {
  const n = ejes.length;
  const c = 50, r = 34;
  const punto = (i: number, escala: number) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [c + Math.cos(ang) * r * escala, c + Math.sin(ang) * r * escala] as const;
  };
  const poligono = (escalas: number[]) => escalas.map((e, i) => punto(i, e).join(',')).join(' ');
  const escala = (v: number | undefined) => Math.max(0.02, (v ?? 50) / 100);
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[26rem]" role="img" aria-label={etiqueta}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((e) => (
          <polygon key={e} points={poligono(ejes.map(() => e))} fill="none" stroke="var(--borde-suave)" strokeWidth={e === 0.5 ? 0.6 : 0.3} strokeDasharray={e === 0.5 ? '1.2 1' : undefined} />
        ))}
        {ejes.map((_, i) => { const [x, y] = punto(i, 1); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--borde-suave)" strokeWidth="0.3" />; })}
        {series.map((s, k) => {
          const e = ESTILOS_SERIE[k];
          return (
            <g key={s.nombre + k}>
              <polygon points={poligono(ejes.map((x) => escala(s.valores[x.id])))} fill={k === 0 ? e.color : 'none'} fillOpacity={k === 0 ? 0.12 : undefined}
                stroke={e.color} strokeWidth="0.9" strokeDasharray={e.guiones?.split(' ').map((v) => Number(v) * 0.4).join(' ')} strokeLinejoin="round" />
              {ejes.map((x, i) => {
                const [px, py] = punto(i, escala(s.valores[x.id]));
                if (e.forma === 'cuadrado') return <rect key={x.id} x={px - 1.3} y={py - 1.3} width="2.6" height="2.6" fill={e.color} />;
                if (e.forma === 'triangulo') return <polygon key={x.id} points={`${px},${py - 1.7} ${px + 1.6},${py + 1.2} ${px - 1.6},${py + 1.2}`} fill={e.color} />;
                return <circle key={x.id} cx={px} cy={py} r="1.4" fill={e.color} />;
              })}
            </g>
          );
        })}
      </svg>
      {ejes.map((x, i) => {
        const [px, py] = punto(i, 1.22);
        return (
          <span key={x.id} aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center font-medium leading-tight" style={{ left: `${px}%`, top: `${py}%` }}>
            {x.nombre}
          </span>
        );
      })}
    </div>
  );
}
