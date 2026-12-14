// Brand board de 1920 × 1080 (sección "Entregables" del brief): nombre con la letra de títulos (logotipo provisional),
// paleta con proporciones y códigos, par tipográfico con muestra, tres palabras de personalidad, personaje de fondo
// y una aplicación de ejemplo. Se dibuja en HTML con estilos en línea para que el PNG salga igual que en pantalla.
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useProyecto, useT } from '../../app/contexto';
import { arquetipoPorId, preguntaPorId } from '../../data';
import { contraste } from '../../engine/contrast';
import { formatoCmyk, formatoRgb } from '../../engine/oklch';
import { FRASE_PRUEBA } from '../../engine/typography';
import { nombreDeColor } from '../../engine/colorUtil';
import { useApp } from '../../store/store';
import { Aplicacion } from '../color-lab/Aplicaciones';
import { datosPieza } from '../color-lab/LaboratorioColor';
import { fechaLarga } from '../export/manual';
import { pesoTitulo, pilaFuente } from '../typography/cargarFuentes';
import type { Rol } from '../../types';

export const ANCHO_BOARD = 1920;
export const ALTO_BOARD = 1080;
const ROLES: Rol[] = ['principal', 'secundario', 'acento', 'neutro_oscuro', 'neutro_claro'];
const ORDEN_PROPORCION: Rol[] = ['neutro_claro', 'principal', 'acento', 'secundario', 'neutro_oscuro'];


/** Tamaño de letra para que el nombre quepa en el ancho (hasta tres líneas). */
function tamanoNombre(nombre: string, ancho: number): number {
  const palabras = nombre.split(/\s+/);
  const larga = Math.max(...palabras.map((p) => p.length), 1);
  const porLinea = Math.max(larga, nombre.length / 3);
  return Math.round(Math.max(56, Math.min(150, ancho / (porLinea * 0.6))));
}

/** Datos del board a partir del análisis del proyecto. */
export function useDatosBoard() {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const consultor = useApp((s) => s.ajustes.consultor);
  const logo = useApp((s) => s.ajustes.logoConsultor);
  const p = analisis.color.activa;
  const par = analisis.tipografia.activo;
  const voz = analisis.voz;
  const eslogan = voz.esloganes[Math.min(proyecto.esloganElegido ?? 0, voz.esloganes.length - 1)]?.texto ?? '';
  const palabras = voz.rasgos.map((r) => preguntaPorId.get('E3')?.opciones?.find((o) => o.id === r.id)?.etiqueta ?? r.id)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1));
  const personaje = analisis.personalidad.principal ? arquetipoPorId.get(analisis.personalidad.principal)?.nombre : undefined;
  return {
    nombre: proyecto.nombre || t('kit.sinNombre'), nicho: proyecto.nicho, propuesta: p, par, eslogan, palabras, personaje,
    pie: [consultor.trim(), fechaLarga()].filter(Boolean).join(' · '),
    logo,
  };
}
export type DatosBoard = ReturnType<typeof useDatosBoard>;

function Etiqueta({ children, color, fuente }: { children: ReactNode; color: string; fuente: string }) {
  return <p style={{ margin: 0, fontFamily: fuente, fontSize: 22, fontWeight: 400, letterSpacing: '0.12em', textTransform: 'uppercase', color }}>{children}</p>;
}

/** El board a tamaño real (1920 × 1080). */
export const BrandBoard = forwardRef<HTMLDivElement, { datos: DatosBoard }>(function BrandBoard({ datos }, ref) {
  const t = useT();
  const { propuesta: p, par } = datos;
  const c = p.colores;
  const titulos = pilaFuente(par.titulos);
  const texto = pilaFuente(par.texto);
  const pesoT = pesoTitulo(par.titulos);
  const sobre = (fondo: string) => (contraste(c.neutro_oscuro, fondo) >= contraste(c.neutro_claro, fondo) ? c.neutro_oscuro : c.neutro_claro);
  const sobrePrincipal = c[p.textoSobrePrincipal];
  const suave = sobre(c.neutro_claro);
  const partes = ORDEN_PROPORCION.filter((r) => p.proporciones[r] > 0);
  const raiz: CSSProperties = {
    width: ANCHO_BOARD, height: ALTO_BOARD, display: 'flex', backgroundColor: c.neutro_claro, color: suave,
    fontFamily: texto, fontSize: 22, lineHeight: 1.35, overflow: 'hidden', boxSizing: 'border-box', textAlign: 'left',
  };
  return (
    <div ref={ref} style={raiz} lang="es">
      {/* Columna de marca */}
      <div style={{ width: 640, height: '100%', boxSizing: 'border-box', padding: '72px 56px', backgroundColor: c.principal, color: sobrePrincipal, display: 'flex', flexDirection: 'column' }}>
        <Etiqueta color={sobrePrincipal} fuente={texto}>{t('kit.board.logotipo')}</Etiqueta>
        <p style={{ margin: '28px 0 0', fontFamily: titulos, fontWeight: pesoT, fontSize: tamanoNombre(datos.nombre, 528), lineHeight: 1.02, overflowWrap: 'anywhere' }}>{datos.nombre}</p>
        <div style={{ width: 96, height: 10, backgroundColor: c.acento, marginTop: 36 }} />
        {datos.eslogan && <p style={{ margin: '32px 0 0', fontSize: 40, lineHeight: 1.2 }}>{datos.eslogan}</p>}
        <div style={{ marginTop: 'auto' }}>
          {datos.palabras.length > 0 && (
            <>
              <Etiqueta color={sobrePrincipal} fuente={texto}>{t('kit.board.personalidad')}</Etiqueta>
              <p style={{ margin: '10px 0 0', fontFamily: titulos, fontWeight: pesoT, fontSize: 40, lineHeight: 1.2 }}>{datos.palabras.join(' · ')}</p>
            </>
          )}
          {datos.personaje && (
            <>
              <div style={{ height: 28 }} />
              <Etiqueta color={sobrePrincipal} fuente={texto}>{t('kit.board.personaje')}</Etiqueta>
              <p style={{ margin: '10px 0 0', fontSize: 32 }}>{datos.personaje}</p>
            </>
          )}
        </div>
      </div>

      {/* Sistema visual */}
      <div style={{ flex: 1, boxSizing: 'border-box', padding: '64px 72px 48px', display: 'flex', flexDirection: 'column' }}>
        <Etiqueta color={suave} fuente={texto}>{t('kit.board.paleta')}</Etiqueta>
        <div style={{ display: 'flex', height: 48, marginTop: 16, borderRadius: 8, overflow: 'hidden', border: `2px solid ${c.neutro_oscuro}` }}>
          {partes.map((r) => <div key={r} style={{ width: `${p.proporciones[r]}%`, backgroundColor: c[r] }} />)}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 20 }}>
          {partes.map((r) => t('color.lab.parteProporcion', { valor: p.proporciones[r], rol: t(`color.rol.${r}`).toLocaleLowerCase('es') })).join(' · ')}
        </p>
        <div style={{ display: 'flex', gap: 20, marginTop: 24 }}>
          {ROLES.map((r) => (
            <div key={r} style={{ flex: 1, minWidth: 0 }}>
              <div style={{ height: 120, borderRadius: 10, backgroundColor: c[r], border: `2px solid ${c.neutro_oscuro}`, display: 'flex', alignItems: 'flex-end', padding: 12, boxSizing: 'border-box' }}>
                <span style={{ color: sobre(c[r]), fontSize: 20, fontWeight: 700 }}>{t(`color.rol.${r}`)}</span>
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 22, fontWeight: 700 }}>{nombreDeColor(c[r])}</p>
              <p style={{ margin: '2px 0 0', fontSize: 20 }}>{c[r].toUpperCase()}</p>
              <p style={{ margin: '2px 0 0', fontSize: 18 }}>{`RGB ${formatoRgb(c[r]).slice(4, -1)}`}</p>
              <p style={{ margin: '2px 0 0', fontSize: 18 }}>{formatoCmyk(c[r])}</p>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 56, marginTop: 44, flex: 1, minHeight: 0 }}>
          <div style={{ flex: '0 0 520px', display: 'flex', flexDirection: 'column' }}>
            <Etiqueta color={suave} fuente={texto}>{t('kit.board.letras')}</Etiqueta>
            <div style={{ display: 'flex', gap: 40, marginTop: 12 }}>
              <div>
                <p style={{ margin: 0, fontFamily: titulos, fontWeight: pesoT, fontSize: 112, lineHeight: 1 }}>Aa</p>
                <p style={{ margin: '8px 0 0', fontSize: 22 }}><strong>{par.titulos}</strong><br />{t('kit.board.titulos')}</p>
              </div>
              <div>
                <p style={{ margin: 0, fontFamily: texto, fontSize: 112, lineHeight: 1 }}>Aa</p>
                <p style={{ margin: '8px 0 0', fontSize: 22 }}><strong>{par.texto}</strong><br />{t('kit.board.texto')}</p>
              </div>
            </div>
            <p style={{ margin: '24px 0 0', fontFamily: titulos, fontWeight: pesoT, fontSize: 34, lineHeight: 1.15, color: p.tonosTexto.principal ?? c.principal }}>{FRASE_PRUEBA}</p>
            <p style={{ margin: '12px 0 0', fontSize: 22 }}>{t('tipografia.muestraParrafo')}</p>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <Etiqueta color={suave} fuente={texto}>{t('kit.board.aplicacion')}</Etiqueta>
            <div style={{ marginTop: 16 }}>
              <Aplicacion pieza="tarjeta" datos={{ ...datosPieza(p, 'normal', datos.nombre, datos.nicho, par) }} propuesta={t(`color.estrategia.nombre.${p.estrategia}`)} />
            </div>
          </div>
        </div>
        <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 16 }}>
          {datos.logo && <img src={datos.logo} alt="" style={{ height: 40, maxWidth: 200, objectFit: 'contain' }} />}
          <p style={{ margin: 0, fontSize: 18 }}>{t('kit.board.pie', { pie: datos.pie })}</p>
        </div>
      </div>
    </div>
  );
});

/** Vista previa a escala del board, del ancho del contenedor. */
export function VistaBoard({ datos, etiqueta, boardRef }: { datos: DatosBoard; etiqueta: string; boardRef?: React.Ref<HTMLDivElement> }) {
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0.4);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setEscala(el.clientWidth / ANCHO_BOARD || 0.4);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={caja} role="img" aria-label={etiqueta} className="relative w-full overflow-hidden rounded-lg border border-borde-fuerte" style={{ aspectRatio: `${ANCHO_BOARD} / ${ALTO_BOARD}` }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${escala})`, transformOrigin: 'top left' }}>
        <BrandBoard ref={boardRef} datos={datos} />
      </div>
    </div>
  );
}
