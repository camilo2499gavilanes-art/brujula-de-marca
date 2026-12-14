// Aplicaciones en vivo hechas con SVG (sin fotos externas). Muestran los colores en uso, con los espacios
// legales que exige cada sector en Colombia: INVIMA, tabla nutricional y sellos; NSO; RNT; logos de financiadores.
import type { ReactNode } from 'react';
import { useT } from '../../app/contexto';
import { pesoTitulo, pilaFuente } from '../typography/cargarFuentes';
import { contraste } from '../../engine/contrast';
import type { Rol } from '../../types';

export const PIEZAS = ['tarjeta', 'post', 'historia', 'web', 'etiqueta', 'fachada', 'camiseta', 'boton'] as const;
export type Pieza = (typeof PIEZAS)[number];

export interface DatosPieza {
  colores: Record<Rol, string>;
  /** Tonos "para letras" de los colores de marca, cuando hacen falta para texto sobre el neutro claro. */
  tonos: Partial<Record<Rol, string>>;
  nombre: string;
  nicho: string;
  fuentes?: { titulos: string; texto: string };
}

type Legal = 'alimentos' | 'cosmeticos' | 'turismo' | 'social' | null;
export const legalDe = (nicho: string): Legal =>
  nicho === 'alimentos_empacados' || nicho === 'agro_natural' ? 'alimentos' : nicho === 'belleza_estetica' ? 'cosmeticos' : nicho === 'turismo_eventos' ? 'turismo' : nicho === 'social_publico' ? 'social' : null;

function usarPieza(d: DatosPieza) {
  const t = useT();
  const c = d.colores;
  /** El neutro que mejor se lee sobre un fondo. */
  const sobre = (fondo: string) => (contraste(c.neutro_oscuro, fondo) >= contraste(c.neutro_claro, fondo) ? c.neutro_oscuro : c.neutro_claro);
  /** Un color de marca usado como texto sobre el neutro claro: su tono "para letras" si lo necesita. */
  const letra = (rol: Rol) => d.tonos[rol] ?? c[rol];
  const titulos = d.fuentes ? pilaFuente(d.fuentes.titulos) : 'inherit';
  const texto = d.fuentes ? pilaFuente(d.fuentes.texto) : 'inherit';
  // Peso de títulos de la fuente elegida: las de un solo peso (p. ej. Archivo Black) no se engrosan de mentira.
  const pesoT = d.fuentes ? pesoTitulo(d.fuentes.titulos) : 700;
  return { t, c, sobre, letra, titulos, texto, pesoT, legal: legalDe(d.nicho), nombre: (d.nombre || t('color.mockup.marca')).slice(0, 40) };
}

/** Tamaño de letra para que un texto quepa en un ancho (aproximación por número de caracteres). */
const tamPara = (texto: string, ancho: number, maximo: number) => Math.min(maximo, Math.round(ancho / (Math.max(texto.length, 1) * 0.58)));

function Lienzo({ ancho, alto, etiqueta, children }: { ancho: number; alto: number; etiqueta: string; children: ReactNode }) {
  return <svg viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={etiqueta} className="h-auto w-full rounded-lg border border-borde-suave">{children}</svg>;
}

/** Recuadro punteado que reserva un espacio obligatorio. */
function Reserva({ x, y, w, h, texto, color, tam, fuente }: { x: number; y: number; w: number; h: number; texto: string; color: string; tam: number; fuente: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={color} strokeWidth={Math.max(1.5, tam / 10)} strokeDasharray={`${tam / 3} ${tam / 4}`} rx={tam / 4} />
      <text x={x + w / 2} y={y + h / 2 + tam / 3} textAnchor="middle" fontSize={tam} fill={color} fontFamily={fuente}>{texto}</text>
    </g>
  );
}

function Tarjeta(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, letra, titulos, texto, nombre, pesoT } = usarPieza(d);
  return (
    <Lienzo ancho={350} alto={200} etiqueta={d.etiqueta}>
      <rect width={350} height={200} fill={c.neutro_claro} />
      <rect width={112} height={200} fill={c.principal} />
      <text x={56} y={118} textAnchor="middle" fontSize={64} fontWeight={pesoT} fill={sobre(c.principal)} fontFamily={titulos}>{nombre.charAt(0).toUpperCase()}</text>
      <text x={132} y={70} fontSize={tamPara(nombre, 200, 22)} fontWeight={pesoT} fill={letra('principal')} fontFamily={titulos}>{nombre}</text>
      <rect x={132} y={82} width={44} height={5} fill={c.acento} />
      <text x={132} y={118} fontSize={13} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.cargo')}</text>
      <text x={132} y={146} fontSize={12} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.telefono')}</text>
      <text x={132} y={166} fontSize={12} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.correo')}</text>
    </Lienzo>
  );
}

function Post(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, titulos, texto, legal, nombre, pesoT } = usarPieza(d);
  const tx = sobre(c.principal);
  return (
    <Lienzo ancho={1080} alto={1080} etiqueta={d.etiqueta}>
      <rect width={1080} height={1080} fill={c.principal} />
      <circle cx={900} cy={180} r={240} fill={c.secundario} />
      <circle cx={900} cy={180} r={110} fill={c.acento} />
      <text x={90} y={560} fontSize={tamPara(nombre, 900, 104)} fontWeight={pesoT} fill={tx} fontFamily={titulos}>{nombre}</text>
      <text x={90} y={650} fontSize={48} fill={tx} fontFamily={texto}>{t('color.mockup.lema')}</text>
      <rect x={90} y={730} width={330} height={96} rx={48} fill={c.acento} />
      <text x={255} y={792} textAnchor="middle" fontSize={40} fontWeight={600} fill={sobre(c.acento)} fontFamily={texto}>{t('color.mockup.verMas')}</text>
      {legal === 'turismo' && <text x={90} y={990} fontSize={36} fill={tx} fontFamily={texto}>{t('color.mockup.rnt')}</text>}
      {legal === 'social' && <>
        <Reserva x={90} y={920} w={300} h={100} texto={t('color.mockup.entidad')} color={tx} tam={30} fuente={texto} />
        <Reserva x={420} y={920} w={300} h={100} texto={t('color.mockup.entidad')} color={tx} tam={30} fuente={texto} />
      </>}
    </Lienzo>
  );
}

function Historia(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, letra, titulos, texto, legal, nombre, pesoT } = usarPieza(d);
  return (
    <Lienzo ancho={1080} alto={1920} etiqueta={d.etiqueta}>
      <rect width={1080} height={1920} fill={c.neutro_claro} />
      <rect width={1080} height={1000} fill={c.principal} />
      <circle cx={540} cy={1000} r={300} fill={c.secundario} />
      <text x={540} y={420} textAnchor="middle" fontSize={tamPara(nombre, 940, 120)} fontWeight={pesoT} fill={sobre(c.principal)} fontFamily={titulos}>{nombre}</text>
      <text x={540} y={1440} textAnchor="middle" fontSize={64} fontWeight={pesoT} fill={letra('principal')} fontFamily={titulos}>{t('color.mockup.titular')}</text>
      <text x={540} y={1530} textAnchor="middle" fontSize={44} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.subtitulo')}</text>
      <rect x={290} y={1610} width={500} height={120} rx={60} fill={c.acento} />
      <text x={540} y={1688} textAnchor="middle" fontSize={50} fontWeight={600} fill={sobre(c.acento)} fontFamily={texto}>{t('color.mockup.verMas')}</text>
      {legal === 'turismo' && <text x={540} y={1840} textAnchor="middle" fontSize={40} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.rnt')}</text>}
      {legal === 'social' && <>
        <Reserva x={160} y={1780} w={360} h={100} texto={t('color.mockup.entidad')} color={c.neutro_oscuro} tam={32} fuente={texto} />
        <Reserva x={560} y={1780} w={360} h={100} texto={t('color.mockup.entidad')} color={c.neutro_oscuro} tam={32} fuente={texto} />
      </>}
    </Lienzo>
  );
}

function Web(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, letra, titulos, texto, legal, nombre, pesoT } = usarPieza(d);
  const tx = sobre(c.principal);
  const nav = [t('color.mockup.navInicio'), t('color.mockup.navServicios'), t('color.mockup.navContacto')];
  return (
    <Lienzo ancho={1440} alto={640} etiqueta={d.etiqueta}>
      <rect width={1440} height={640} fill={c.principal} />
      <rect width={1440} height={96} fill={c.neutro_claro} />
      <text x={60} y={62} fontSize={tamPara(nombre, 780, 36)} fontWeight={pesoT} fill={letra('principal')} fontFamily={titulos}>{nombre}</text>
      {nav.map((n, i) => <text key={n} x={900 + i * 170} y={60} fontSize={26} fill={c.neutro_oscuro} fontFamily={texto}>{n}</text>)}
      <text x={60} y={270} fontSize={72} fontWeight={pesoT} fill={tx} fontFamily={titulos}>{t('color.mockup.titular')}</text>
      <text x={60} y={340} fontSize={32} fill={tx} fontFamily={texto}>{t('color.mockup.subtitulo')}</text>
      <rect x={60} y={400} width={260} height={80} rx={12} fill={c.acento} />
      <text x={190} y={452} textAnchor="middle" fontSize={30} fontWeight={600} fill={sobre(c.acento)} fontFamily={texto}>{t('color.mockup.comprar')}</text>
      <rect x={350} y={400} width={260} height={80} rx={12} fill="none" stroke={tx} strokeWidth={3} />
      <text x={480} y={452} textAnchor="middle" fontSize={30} fontWeight={600} fill={tx} fontFamily={texto}>{t('color.mockup.verMas')}</text>
      <circle cx={1150} cy={380} r={190} fill={c.secundario} />
      {legal === 'turismo' && <text x={60} y={600} fontSize={26} fill={tx} fontFamily={texto}>{t('color.mockup.rnt')}</text>}
      {legal === 'social' && <>
        <Reserva x={60} y={530} w={240} h={80} texto={t('color.mockup.entidad')} color={tx} tam={24} fuente={texto} />
        <Reserva x={320} y={530} w={240} h={80} texto={t('color.mockup.entidad')} color={tx} tam={24} fuente={texto} />
      </>}
    </Lienzo>
  );
}

function Etiqueta(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, titulos, texto, legal, nombre, pesoT } = usarPieza(d);
  return (
    <Lienzo ancho={800} alto={500} etiqueta={d.etiqueta}>
      <rect width={800} height={500} fill={c.neutro_claro} />
      <rect width={800} height={150} fill={c.principal} />
      <text x={40} y={98} fontSize={tamPara(nombre, 720, 60)} fontWeight={pesoT} fill={sobre(c.principal)} fontFamily={titulos}>{nombre}</text>
      <text x={40} y={215} fontSize={36} fontWeight={600} fill={c.neutro_oscuro} fontFamily={titulos}>{t('color.mockup.producto')}</text>
      <rect x={40} y={240} width={200} height={50} rx={25} fill={c.acento} />
      <text x={140} y={274} textAnchor="middle" fontSize={24} fill={sobre(c.acento)} fontFamily={texto}>{t('color.mockup.variedad')}</text>
      <text x={40} y={460} fontSize={24} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.contenido')}</text>
      <rect x={0} y={490} width={800} height={10} fill={c.secundario} />
      {legal === 'alimentos' && <>
        <Reserva x={440} y={180} w={320} h={130} texto={t('color.mockup.tabla')} color={c.neutro_oscuro} tam={22} fuente={texto} />
        <Reserva x={440} y={322} w={320} h={60} texto={t('color.mockup.sellos')} color={c.neutro_oscuro} tam={20} fuente={texto} />
        <Reserva x={440} y={394} w={320} h={60} texto={t('color.mockup.invima')} color={c.neutro_oscuro} tam={20} fuente={texto} />
      </>}
      {legal === 'cosmeticos' && <Reserva x={440} y={394} w={320} h={60} texto={t('color.mockup.nso')} color={c.neutro_oscuro} tam={22} fuente={texto} />}
    </Lienzo>
  );
}

function Fachada(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, titulos, texto, nombre, pesoT } = usarPieza(d);
  const franjas = Array.from({ length: 12 }, (_, i) => i);
  return (
    <Lienzo ancho={1200} alto={800} etiqueta={d.etiqueta}>
      <rect width={1200} height={800} fill={c.neutro_claro} />
      <rect x={100} y={60} width={1000} height={150} rx={10} fill={c.principal} />
      <text x={600} y={135 + tamPara(nombre, 940, 84) / 3} textAnchor="middle" fontSize={tamPara(nombre, 940, 84)} fontWeight={pesoT} fill={sobre(c.principal)} fontFamily={titulos}>{nombre}</text>
      {franjas.map((i) => <rect key={i} x={100 + i * (1000 / 12)} y={230} width={1000 / 12} height={110} fill={i % 2 ? c.secundario : c.principal} />)}
      <rect x={160} y={380} width={520} height={360} fill={c.neutro_oscuro} fillOpacity={0.12} stroke={c.neutro_oscuro} strokeWidth={6} />
      <rect x={760} y={380} width={260} height={420} fill={c.neutro_oscuro} />
      <rect x={200} y={420} width={180} height={64} rx={8} fill={c.acento} />
      <text x={290} y={464} textAnchor="middle" fontSize={32} fontWeight={600} fill={sobre(c.acento)} fontFamily={texto}>{t('color.mockup.abierto')}</text>
    </Lienzo>
  );
}

function Camiseta(d: DatosPieza & { etiqueta: string }) {
  const { c, sobre, titulos, nombre, pesoT } = usarPieza(d);
  return (
    <Lienzo ancho={600} alto={600} etiqueta={d.etiqueta}>
      <rect width={600} height={600} fill={c.neutro_claro} />
      <path d="M200 70 L120 110 L40 230 L130 280 L160 240 L160 540 L440 540 L440 240 L470 280 L560 230 L480 110 L400 70 Q300 140 200 70 Z" fill={c.principal} stroke={c.neutro_oscuro} strokeWidth={4} />
      <path d="M40 230 L130 280 L144 258 L56 206 Z M560 230 L470 280 L456 258 L544 206 Z" fill={c.acento} />
      <text x={300} y={290} textAnchor="middle" fontSize={tamPara(nombre, 250, 44)} fontWeight={pesoT} fill={sobre(c.principal)} fontFamily={titulos}>{nombre}</text>
    </Lienzo>
  );
}

function BotonInterfaz(d: DatosPieza & { etiqueta: string }) {
  const { t, c, sobre, letra, texto } = usarPieza(d);
  return (
    <Lienzo ancho={600} alto={260} etiqueta={d.etiqueta}>
      <rect width={600} height={260} fill={c.neutro_claro} />
      <rect x={40} y={60} width={240} height={72} rx={12} fill={c.principal} />
      <text x={160} y={106} textAnchor="middle" fontSize={28} fontWeight={600} fill={sobre(c.principal)} fontFamily={texto}>{t('color.mockup.comprar')}</text>
      <rect x={310} y={60} width={240} height={72} rx={12} fill="none" stroke={letra('principal')} strokeWidth={3} />
      <text x={430} y={106} textAnchor="middle" fontSize={28} fontWeight={600} fill={letra('principal')} fontFamily={texto}>{t('color.mockup.verMas')}</text>
      <rect x={40} y={170} width={110} height={44} rx={22} fill={c.acento} />
      <text x={95} y={200} textAnchor="middle" fontSize={22} fontWeight={600} fill={sobre(c.acento)} fontFamily={texto}>{t('color.mockup.nuevo')}</text>
      <text x={170} y={200} fontSize={22} fill={c.neutro_oscuro} fontFamily={texto}>{t('color.mockup.subtitulo')}</text>
    </Lienzo>
  );
}

const COMPONENTES: Record<Pieza, (d: DatosPieza & { etiqueta: string }) => ReactNode> = {
  tarjeta: Tarjeta, post: Post, historia: Historia, web: Web, etiqueta: Etiqueta, fachada: Fachada, camiseta: Camiseta, boton: BotonInterfaz,
};

export function Aplicacion({ pieza, datos, propuesta }: { pieza: Pieza; datos: DatosPieza; propuesta: string }) {
  const t = useT();
  const Componente = COMPONENTES[pieza];
  const etiqueta = t('color.mockup.alt', { pieza: t(`color.mockup.nombre.${pieza}`), propuesta });
  return <Componente {...datos} etiqueta={etiqueta} />;
}

export function Aplicaciones({ datos, propuesta }: { datos: DatosPieza; propuesta: string }) {
  const t = useT();
  const anchas: Pieza[] = ['web', 'fachada', 'etiqueta'];
  return (
    <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {PIEZAS.map((p) => (
        <li key={p} className={anchas.includes(p) ? 'sm:col-span-2' : ''}>
          <figure>
            <div className={p === 'historia' ? 'mx-auto max-w-[14rem]' : ''}><Aplicacion pieza={p} datos={datos} propuesta={propuesta} /></div>
            <figcaption className="mt-2 font-medium">{t(`color.mockup.nombre.${p}`)}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
