// Los 8 pares "esto o aquello" de F3, dibujados con SVG abstracto (sin fotos). Son decorativos: el nombre va en texto.
const V = { w: 160, h: 100 };

function Lienzo({ children, fondo = '#F2EEE8' }: { children?: React.ReactNode; fondo?: string }) {
  return (
    <svg viewBox={`0 0 ${V.w} ${V.h}`} className="h-auto w-full rounded-lg" aria-hidden="true" focusable="false">
      <rect width={V.w} height={V.h} fill={fondo} />
      {children}
    </svg>
  );
}

const DIBUJOS: Record<string, React.ReactNode> = {
  madera: (
    <Lienzo fondo="#B98555">
      {[14, 30, 46, 62, 78, 94].map((y, i) => <path key={y} d={`M0 ${y} C40 ${y - 6 + i} 80 ${y + 7} 160 ${y - 3}`} stroke="#8E5E34" strokeWidth="3" fill="none" />)}
      <ellipse cx="104" cy="50" rx="10" ry="5" fill="none" stroke="#7A4E2A" strokeWidth="3" />
    </Lienzo>
  ),
  metal: (
    <Lienzo fondo="#9AA3AB">
      <defs><linearGradient id="g-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#D7DCE0" /><stop offset=".5" stopColor="#8D969E" /><stop offset="1" stopColor="#C4CACF" /></linearGradient></defs>
      <rect width="160" height="100" fill="url(#g-metal)" />
      {[20, 40, 60, 80, 100, 120, 140].map((x) => <line key={x} x1={x} y1="0" x2={x - 30} y2="100" stroke="#ffffff" strokeOpacity=".35" strokeWidth="2" />)}
      {[[12, 12], [148, 12], [12, 88], [148, 88]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#6B737A" />)}
    </Lienzo>
  ),
  kraft: (
    <Lienzo fondo="#C9A274">
      {Array.from({ length: 40 }, (_, i) => <line key={i} x1={(i * 37) % 160} y1={(i * 23) % 100} x2={((i * 37) % 160) + 6} y2={((i * 23) % 100) + 2} stroke="#9C7A4F" strokeWidth="1.5" />)}
      <rect x="40" y="30" width="80" height="40" fill="none" stroke="#7D5E3A" strokeWidth="2" strokeDasharray="4 3" />
    </Lienzo>
  ),
  brillante: (
    <Lienzo fondo="#F7F7F9">
      <defs><linearGradient id="g-brillo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset=".5" stopColor="#ffffff" stopOpacity=".95" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></linearGradient></defs>
      <rect x="30" y="18" width="100" height="64" rx="4" fill="#DCE3EC" />
      <polygon points="58,18 82,18 52,82 28,82" fill="url(#g-brillo)" />
      <rect x="30" y="18" width="100" height="64" rx="4" fill="none" stroke="#B8C2CE" />
    </Lienzo>
  ),
  vela: (
    <Lienzo fondo="#2B211B">
      <circle cx="80" cy="38" r="34" fill="#F2A541" opacity=".18" />
      <circle cx="80" cy="38" r="18" fill="#F6C36B" opacity=".3" />
      <path d="M80 22 C88 32 86 44 80 46 C74 44 72 32 80 22z" fill="#F8D27A" />
      <rect x="70" y="48" width="20" height="40" rx="2" fill="#EFE4D2" />
    </Lienzo>
  ),
  oficina: (
    <Lienzo fondo="#E9EEF2">
      {[20, 70, 120].map((x) => <rect key={x} x={x} y="10" width="30" height="10" rx="2" fill="#FFFFFF" stroke="#C9D3DB" />)}
      {[20, 70, 120].map((x) => <polygon key={`l${x}`} points={`${x},20 ${x + 30},20 ${x + 40},90 ${x - 10},90`} fill="#FFFFFF" opacity=".55" />)}
      <rect x="10" y="78" width="140" height="6" fill="#B4C0CA" />
    </Lienzo>
  ),
  mano: (
    <Lienzo>
      <path d="M18 70 C30 30 52 78 66 46 S96 22 104 54 S134 76 144 36" fill="none" stroke="#3A3530" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 80 C46 74 70 86 98 78 S132 74 140 82" fill="none" stroke="#3A3530" strokeWidth="2.5" strokeLinecap="round" />
    </Lienzo>
  ),
  geometrica: (
    <Lienzo>
      <circle cx="40" cy="50" r="22" fill="none" stroke="#3A3530" strokeWidth="3" />
      <rect x="70" y="28" width="44" height="44" fill="none" stroke="#3A3530" strokeWidth="3" />
      <polygon points="138,28 156,72 120,72" fill="none" stroke="#3A3530" strokeWidth="3" transform="translate(-6 0)" />
    </Lienzo>
  ),
  selva: (
    <Lienzo fondo="#DCE8D2">
      {[[20, 90, -30], [50, 95, 10], [85, 92, -15], [120, 96, 20], [145, 90, -5]].map(([x, y, r]) => (
        <path key={x} d={`M${x} ${y} C${x - 22} ${y - 40} ${x - 4} ${y - 70} ${x} ${y - 78} C${x + 4} ${y - 70} ${x + 22} ${y - 40} ${x} ${y}z`} fill="#3F7A3A" opacity=".85" transform={`rotate(${r} ${x} ${y})`} />
      ))}
      <path d="M0 100 C40 80 120 84 160 100z" fill="#2F5F2C" />
    </Lienzo>
  ),
  ciudad: (
    <Lienzo fondo="#DDE3EA">
      {[[8, 46, 22], [32, 26, 20], [54, 56, 18], [74, 16, 24], [100, 40, 20], [122, 30, 30]].map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height={100 - y} fill="#56657A" />)}
      {Array.from({ length: 18 }, (_, i) => <rect key={`v${i}`} x={12 + (i % 6) * 24} y={50 + Math.floor(i / 6) * 14} width="5" height="6" fill="#E9EEF3" />)}
    </Lienzo>
  ),
  mate: <Lienzo fondo="#8C7E70"><rect x="30" y="20" width="100" height="60" rx="8" fill="#6F6357" /></Lienzo>,
  brillo: (
    <Lienzo fondo="#8C7E70">
      <defs><radialGradient id="g-brillo2" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".9" /><stop offset=".25" stopColor="#A99A8B" /><stop offset="1" stopColor="#4D433A" /></radialGradient></defs>
      <rect x="30" y="20" width="100" height="60" rx="8" fill="url(#g-brillo2)" />
    </Lienzo>
  ),
  redondeado: (
    <Lienzo>
      <circle cx="44" cy="54" r="26" fill="#9C8E80" />
      <rect x="78" y="24" width="60" height="52" rx="26" fill="#C3B6A8" />
    </Lienzo>
  ),
  anguloso: (
    <Lienzo>
      <polygon points="18,80 48,18 78,80" fill="#9C8E80" />
      <polygon points="84,24 146,24 132,80 70,80" fill="#C3B6A8" />
    </Lienzo>
  ),
  espacio: <Lienzo fondo="#FAF8F5"><circle cx="80" cy="50" r="6" fill="#3A3530" /></Lienzo>,
  detalle: (
    <Lienzo fondo="#FAF8F5">
      {Array.from({ length: 56 }, (_, i) => {
        const x = 8 + (i % 14) * 11, y = 10 + Math.floor(i / 14) * 22;
        return i % 3 === 0 ? <circle key={i} cx={x} cy={y + 6} r="3.5" fill="#3A3530" /> : i % 3 === 1 ? <rect key={i} x={x - 3} y={y + 2} width="7" height="7" fill="#9C8E80" /> : <polygon key={i} points={`${x},${y} ${x + 4},${y + 9} ${x - 4},${y + 9}`} fill="#C3B6A8" />;
      })}
    </Lienzo>
  ),
};

export function DibujoPar({ opcion }: { opcion: string }) {
  return <>{DIBUJOS[opcion] ?? <Lienzo />}</>;
}
