// Manual básico en PDF (tamaño carta): portada y 12 o 13 secciones, con la letra y los colores de la marca.
// Los supuestos del modo Exprés y lo que falta por responder van marcados en cada línea y listados al final.
import type { ReactNode } from 'react';
import { Document, Image, Link, Page, Polygon, Svg, Text, View, Line as LineaSvg, Circle } from '@react-pdf/renderer';
import { contraste } from '../../../engine/contrast';
import type { DatosManual, ParManual } from '../manual';
import { ANCHO_CARTA, BLANCO, Encabezado, Etiqueta, Lineas, MARGEN, Marca, Pie, Swatch, tinta, type FuentesPdf } from './comunes';

const ANCHO_UTIL = ANCHO_CARTA - MARGEN * 2;
const COLOR_ESTADO = { cumplido: '#1E6B34', en_camino: '#7A4B00', pendiente: '#8A1C1C' } as const;

export function ManualPdf({ datos: d, fuentes: f }: { datos: DatosManual; fuentes: FuentesPdf }) {
  const c = tinta(d.colores);
  const s = d.secciones;
  const et = d.etiquetas;
  const pie = (color: string) => <Pie consultor={d.consultor} logo={d.logo} marca={d.marca} pagina={et.pagina} color={color} fuente={f.texto} />;
  const pagina = (numero: number, titulo: string, intro: string, hijos: ReactNode) => (
    <Page size="LETTER" style={{ paddingTop: MARGEN, paddingHorizontal: MARGEN, paddingBottom: 64, backgroundColor: BLANCO, color: c.texto, fontFamily: f.texto }}>
      <Encabezado numero={numero} titulo={titulo} intro={intro} f={f} c={c} />
      {hijos}
      {pie(c.suave)}
    </Page>
  );
  const sub = (texto: string, mt = 16) => <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 13, color: c.texto, marginTop: mt, marginBottom: 4 }}>{texto}</Text>;
  const negrita = { fontFamily: f.texto, fontWeight: f.pesoNegrita } as const;

  return (
    <Document title={`${d.titulo} · ${d.marca}`} author={d.consultor || 'Brújula de Marca'} creator="Brújula de Marca" producer="Brújula de Marca" language="es">
      <Portada d={d} f={f} pie={pie(d.textoSobrePrincipal)} />

      {pagina(1, s.plataforma.titulo, s.plataforma.intro, <Lineas lineas={s.plataforma.lineas} f={f} c={c} etiquetas={et} tam={12} separacion={14} />)}
      {pagina(2, s.publico.titulo, s.publico.intro, <Lineas lineas={s.publico.lineas} f={f} c={c} etiquetas={et} />)}
      {pagina(3, s.posicionamiento.titulo, s.posicionamiento.intro, <Lineas lineas={s.posicionamiento.lineas} f={f} c={c} etiquetas={et} tam={11.5} separacion={12} />)}

      {pagina(4, s.personalidad.titulo, s.personalidad.intro, (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Radar valores={s.personalidad.dimensiones} color={d.colores.principal} f={f} c={c} />
            <View style={{ flexGrow: 1, flexBasis: 0, marginLeft: 16 }}>
              {s.personalidad.dimensiones.map((x) => (
                <View key={x.id} style={{ marginBottom: 7 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ ...negrita, fontSize: 10 }}>{x.nombre}</Text>
                    <Text style={{ fontSize: 10 }}>{x.valor}</Text>
                  </View>
                  <View style={{ height: 5, backgroundColor: '#EEEEEE', borderRadius: 3, marginTop: 3 }}>
                    <View style={{ height: 5, width: `${Math.max(2, Math.min(100, x.valor))}%`, backgroundColor: d.colores.principal, borderRadius: 3 }} />
                  </View>
                </View>
              ))}
            </View>
          </View>
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            {s.personalidad.arquetipos.map((a, i) => (
              <View key={a.rol} style={{ flexGrow: 1, flexBasis: 0, marginLeft: i ? 12 : 0, borderWidth: i ? 0.75 : 1.5, borderColor: i ? '#CCCCCC' : d.colores.principal, borderRadius: 6, padding: 10 }}>
                <Etiqueta color={c.suave} fuente={f.texto}>{a.rol}</Etiqueta>
                <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 15, marginTop: 3 }}>{a.nombre}</Text>
                <Text style={{ ...negrita, fontSize: 9.5, marginTop: 2 }}>{a.motivacion}</Text>
                <Text style={{ fontSize: 9.5, lineHeight: 1.4, marginTop: 4 }}>{a.simple}</Text>
                <Text style={{ fontSize: 9.5, lineHeight: 1.4, marginTop: 4, color: c.suave }}>«{a.frase}»</Text>
              </View>
            ))}
          </View>
          <Lineas lineas={s.personalidad.lineas} f={f} c={c} etiquetas={et} tam={10} />
        </View>
      ))}

      {pagina(5, s.prisma.titulo, s.prisma.intro, (
        <View>
          {[0, 2, 4].map((i) => (
            <View key={i} wrap={false}>
              {i !== 2 && <Etiqueta color={c.suave} fuente={f.texto} style={{ marginTop: i ? 10 : 0, marginBottom: 4 }}>{i === 0 ? s.prisma.emisor : s.prisma.receptor}</Etiqueta>}
              <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                {s.prisma.caras.slice(i, i + 2).map((cara, k) => (
                  <View key={cara.nombre} style={{ flexGrow: 1, flexBasis: 0, marginLeft: k ? 10 : 0, borderWidth: 0.75, borderColor: '#CCCCCC', borderRadius: 6, padding: 9 }}>
                    <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 12 }}>{cara.nombre}</Text>
                    <Text style={{ fontSize: 8.5, color: c.suave, marginTop: 1 }}>{cara.desc}</Text>
                    <Lineas lineas={cara.lineas} f={f} c={c} etiquetas={et} tam={9} separacion={4} />
                    {cara.colores.length > 0 && (
                      <View style={{ flexDirection: 'row', marginTop: 4 }}>
                        {cara.colores.map((hex) => (
                          <View key={hex} style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
                            <Swatch hex={hex} ancho={10} alto={10} radio={2} />
                            <Text style={{ fontSize: 8.5, marginLeft: 3 }}>{hex.toUpperCase()}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      ))}

      {pagina(6, s.paleta.titulo, s.paleta.intro, (
        <View>
          <View style={{ flexDirection: 'row', height: 22, borderRadius: 4, overflow: 'hidden', borderWidth: 0.5, borderColor: '#BBBBBB' }}>
            {[...s.paleta.colores].filter((x) => x.proporcion > 0).sort((x, y) => y.proporcion - x.proporcion).map((x) => (
              <View key={x.rol} style={{ width: `${x.proporcion}%`, backgroundColor: x.hex }} />
            ))}
          </View>
          <Text style={{ fontSize: 9, color: c.suave, marginTop: 4 }}>{s.paleta.proporciones}</Text>
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            {s.paleta.colores.map((x, i) => (
              <View key={x.rol} style={{ flexGrow: 1, flexBasis: 0, marginLeft: i ? 8 : 0 }}>
                <View style={{ height: 64, backgroundColor: x.hex, borderRadius: 4, borderWidth: 0.5, borderColor: '#BBBBBB', padding: 5, justifyContent: 'flex-end' }}>
                  <Text style={{ fontSize: 7.5, color: contraste('#000000', x.hex) >= contraste('#FFFFFF', x.hex) ? '#000000' : '#FFFFFF' }}>{x.rolNombre}</Text>
                </View>
                <Text style={{ ...negrita, fontSize: 9.5, marginTop: 4 }}>{x.nombre}</Text>
                {([['hex', x.hex], ['rgb', x.rgb], ['cmyk', x.cmyk], ['oklch', x.oklch]] as const).map(([k, v]) => (
                  <Text key={k} style={{ fontSize: 7.5, lineHeight: 1.35, marginTop: 1 }}>{s.paleta.etiquetas[k]} {k === 'hex' ? v : v.replace(/^oklch\(|\)$/g, '')}</Text>
                ))}
                {x.paraLetras && <Text style={{ fontSize: 7.5, marginTop: 2, color: c.suave }}>{s.paleta.paraLetras}: {x.paraLetras}</Text>}
              </View>
            ))}
          </View>
          <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 13, marginTop: 16, marginBottom: 6 }}>{s.paleta.escalas}</Text>
          {s.paleta.colores.filter((x) => x.escala).map((x) => (
            <View key={x.rol} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }} wrap={false}>
              <Text style={{ fontSize: 8.5, width: 70 }}>{x.rolNombre}</Text>
              {x.escala!.map((e) => (
                <View key={e.paso} style={{ flexGrow: 1, flexBasis: 0, marginLeft: 2 }}>
                  <Swatch hex={e.hex} ancho="100%" alto={18} radio={2} />
                  <Text style={{ fontSize: 6.5, marginTop: 1, textAlign: 'center' }}>{e.paso}</Text>
                  <Text style={{ fontSize: 6.5, textAlign: 'center', color: c.suave }}>{e.hex}</Text>
                </View>
              ))}
            </View>
          ))}
          {s.paleta.colores.some((x) => x.razon) && (
            <View style={{ marginTop: 8 }}>
              {s.paleta.colores.filter((x) => x.razon).slice(0, 3).map((x) => (
                <Text key={x.rol} style={{ fontSize: 8.5, lineHeight: 1.4, marginTop: 2 }}><Text style={negrita}>{x.rolNombre}: </Text>{x.razon}</Text>
              ))}
            </View>
          )}
          <Text style={{ fontSize: 8.5, lineHeight: 1.4, color: c.suave, marginTop: 10 }}>{s.paleta.nota}</Text>
        </View>
      ))}

      {pagina(7, s.usos.titulo, s.usos.intro, (
        <View>
          {sub(s.usos.tituloCorrectos, 0)}
          <Pares pares={s.usos.correctos} muestra={s.usos.muestra} f={f} c={c} />
          {s.usos.incorrectos.length > 0 && (
            <View>
              {sub(s.usos.tituloIncorrectos)}
              <Pares pares={s.usos.incorrectos} muestra={s.usos.muestra} f={f} c={c} tachado />
            </View>
          )}
          <View style={{ marginTop: 14 }}>
            {s.usos.reglas.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', marginTop: 4 }}>
                <Text style={{ fontSize: 10, width: 12 }}>-</Text>
                <Text style={{ fontSize: 10, lineHeight: 1.4, flexShrink: 1 }}>{r}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}

      {pagina(8, s.tipografia.titulo, s.tipografia.intro, (
        <View>
          <View style={{ flexDirection: 'row' }}>
            {([[s.tipografia.etiquetaTitulos, f.titulos, f.pesoTitulos], [s.tipografia.etiquetaTexto, f.texto, 400]] as const).map(([etiqueta, familia, peso], i) => (
              <View key={etiqueta} style={{ flexGrow: 1, flexBasis: 0, marginLeft: i ? 16 : 0, borderWidth: 0.75, borderColor: '#CCCCCC', borderRadius: 6, padding: 12 }}>
                <Text style={{ fontFamily: familia, fontWeight: peso, fontSize: 54, lineHeight: 1.1 }}>Aa</Text>
                <Text style={{ ...negrita, fontSize: 10, marginTop: 4 }}>{etiqueta}</Text>
              </View>
            ))}
          </View>
          <Text style={{ fontSize: 9.5, color: c.suave, marginTop: 6 }}>{s.tipografia.caracter}</Text>
          <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 20, lineHeight: 1.2, marginTop: 12, color: c.titulo }}>{s.tipografia.frase}</Text>
          <Text style={{ fontSize: 11, lineHeight: 1.5, marginTop: 6 }}>{s.tipografia.parrafo}</Text>
          {sub(s.tipografia.escalaTitulo)}
          <Text style={{ fontSize: 9, color: c.suave, marginBottom: 4 }}>{s.tipografia.escalaNota}</Text>
          <View style={{ flexDirection: 'row', borderBottomWidth: 0.75, borderColor: '#CCCCCC', paddingBottom: 3 }}>
            {s.tipografia.columnas.map((x, i) => <Text key={x} style={{ ...negrita, fontSize: 9, width: i ? 80 : 180 }}>{x}</Text>)}
          </View>
          {s.tipografia.escala.map((x) => (
            <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.5, borderColor: '#E3E3E3', paddingVertical: 3 }}>
              <Text style={{ fontFamily: x.id === 'cuerpo' ? f.texto : f.titulos, fontWeight: x.id === 'cuerpo' ? 400 : f.pesoTitulos, fontSize: Math.min(22, x.pt), width: 180 }}>{x.nombre}</Text>
              <Text style={{ fontSize: 9, width: 80 }}>{x.px} px</Text>
              <Text style={{ fontSize: 9, width: 80 }}>{String(x.pt).replace('.', ',')} pt</Text>
            </View>
          ))}
          <View style={{ marginTop: 10 }}>
            {s.tipografia.reglas.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', marginTop: 3 }}>
                <Text style={{ fontSize: 9.5, width: 12 }}>-</Text>
                <Text style={{ fontSize: 9.5, lineHeight: 1.4, flexShrink: 1 }}>{r}</Text>
              </View>
            ))}
          </View>
          {s.tipografia.razon && <Text style={{ fontSize: 9, lineHeight: 1.4, color: c.suave, marginTop: 8 }}>{s.tipografia.razon}</Text>}
        </View>
      ))}

      {pagina(9, s.voz.titulo, s.voz.intro, (
        <View>
          <Text style={{ ...negrita, fontSize: 11 }}>{s.voz.trato}</Text>
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <View style={{ flexGrow: 1, flexBasis: 0 }}>
              <Etiqueta color={c.suave} fuente={f.texto}>{s.voz.etiquetas.rasgos}</Etiqueta>
              {s.voz.rasgos.map((r) => <Text key={r} style={{ fontSize: 10, lineHeight: 1.4, marginTop: 3 }}>{r}</Text>)}
            </View>
            <View style={{ flexGrow: 1, flexBasis: 0, marginLeft: 16 }}>
              <Etiqueta color={c.suave} fuente={f.texto}>{s.voz.etiquetas.ejes}</Etiqueta>
              {s.voz.ejes.map((x) => (
                <View key={x.nombre} style={{ marginTop: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 8.5 }}>{x.izquierda}</Text>
                    <Text style={{ ...negrita, fontSize: 8.5 }}>{x.nombre} · {x.valor}/7</Text>
                    <Text style={{ fontSize: 8.5 }}>{x.derecha}</Text>
                  </View>
                  <View style={{ height: 4, backgroundColor: '#EEEEEE', borderRadius: 2, marginTop: 2 }}>
                    <View style={{ position: 'absolute', left: `${((x.valor - 1) / 6) * 100}%`, top: -2, width: 8, height: 8, marginLeft: -4, borderRadius: 4, backgroundColor: d.colores.principal }} />
                  </View>
                </View>
              ))}
            </View>
          </View>
          {sub(s.voz.etiquetas.ejemplos, 12)}
          {s.voz.ejemplos.map((x, i) => (
            <View key={i} wrap={false} style={{ borderTopWidth: 0.5, borderColor: '#DDDDDD', paddingTop: 4, marginTop: 4 }}>
              <Text style={{ ...negrita, fontSize: 9.5 }}>{x.situacion}</Text>
              <View style={{ flexDirection: 'row', marginTop: 2 }}>
                <Text style={{ fontSize: 9, lineHeight: 1.35, flexGrow: 1, flexBasis: 0 }}><Text style={negrita}>{s.voz.etiquetas.asiSi}: </Text>{x.si}</Text>
                <Text style={{ fontSize: 9, lineHeight: 1.35, flexGrow: 1, flexBasis: 0, marginLeft: 10, color: c.suave }}><Text style={negrita}>{s.voz.etiquetas.asiNo}: </Text>{x.no}</Text>
              </View>
            </View>
          ))}
          <Lineas lineas={s.voz.palabras} f={f} c={c} etiquetas={et} tam={9.5} separacion={8} />
          <Lineas lineas={s.voz.muestras} f={f} c={c} etiquetas={et} tam={9.5} separacion={8} />
        </View>
      ))}

      {pagina(10, s.aplicaciones.titulo, s.aplicaciones.intro, (
        <View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {s.aplicaciones.piezas.map((p) => {
              const ancho = (ANCHO_UTIL - 12) / 2;
              const alto = p.ancho && p.alto ? Math.min(190, (ancho * p.alto) / p.ancho) : 120;
              return (
                <View key={p.nombre} style={{ width: ancho, marginBottom: 10 }} wrap={false}>
                  {p.imagen
                    ? <Image src={p.imagen} style={{ width: ancho, height: alto, objectFit: 'contain' }} />
                    : <View style={{ width: ancho, height: alto, borderWidth: 0.75, borderStyle: 'dashed', borderColor: '#BBBBBB', borderRadius: 4, justifyContent: 'center', alignItems: 'center' }}><Text style={{ fontSize: 9, color: c.suave }}>{s.aplicaciones.sinImagen}</Text></View>}
                  <Text style={{ ...negrita, fontSize: 9.5, marginTop: 3 }}>{p.nombre}</Text>
                </View>
              );
            })}
          </View>
          <Lineas lineas={s.aplicaciones.lineas} f={f} c={c} etiquetas={et} tam={9.5} separacion={6} />
        </View>
      ))}

      {pagina(11, s.solidez.titulo, s.solidez.intro, (
        <View>
          <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 18, color: c.titulo }}>{s.solidez.total}</Text>
          {s.solidez.ideales.map((x) => (
            <View key={x.nombre} wrap={false} style={{ flexDirection: 'row', borderBottomWidth: 0.5, borderColor: '#DDDDDD', paddingVertical: 6 }}>
              <View style={{ width: 120 }}>
                <Text style={{ ...negrita, fontSize: 10 }}>{x.nombre}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: COLOR_ESTADO[x.estado], backgroundColor: x.estado === 'pendiente' ? BLANCO : COLOR_ESTADO[x.estado], opacity: x.estado === 'en_camino' ? 0.6 : 1, marginRight: 4 }} />
                  <Text style={{ fontSize: 8.5, color: COLOR_ESTADO[x.estado] }}>{x.estadoTexto}</Text>
                </View>
              </View>
              <Text style={{ fontSize: 9.5, lineHeight: 1.4, flexGrow: 1, flexBasis: 0 }}>{x.razon}</Text>
            </View>
          ))}
          <Text style={{ fontSize: 8.5, color: c.suave, marginTop: 8 }}>{s.solidez.fuente}</Text>
        </View>
      ))}

      {pagina(12, s.pasos.titulo, s.pasos.intro, (
        <View>
          {s.pasos.pasos.map((x, i) => (
            <View key={i} wrap={false} style={{ flexDirection: 'row', marginTop: 6 }}>
              <Text style={{ ...negrita, fontSize: 10.5, width: 20, color: c.titulo }}>{i + 1}.</Text>
              <View style={{ flexShrink: 1 }}>
                <Text style={{ fontSize: 10.5, lineHeight: 1.4 }}>{x.texto}</Text>
                {x.url && (
                  <Link src={x.url} style={{ color: c.titulo, marginTop: 1 }}>
                    <Text style={{ fontSize: 9 }}>{x.urlTexto}</Text>
                    <Text style={{ fontSize: 7.5 }}>{'\n'}{x.url}</Text>
                  </Link>
                )}
              </View>
            </View>
          ))}
          {sub(s.pasos.indicadoresTitulo, 18)}
          <Lineas lineas={s.pasos.indicadores} f={f} c={c} etiquetas={et} tam={10} separacion={6} />
        </View>
      ))}

      {s.pendientes && pagina(13, s.pendientes.titulo, s.pendientes.intro, (
        <View>
          {s.pendientes.faltan.length > 0 && (
            <View>
              {sub(s.pendientes.tituloFaltan, 0)}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {s.pendientes.faltan.map((x) => (
                  <View key={x.texto} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                    <Text style={{ fontSize: 9.5 }}>{x.texto}</Text>
                    <Marca marca="pendiente" etiquetas={et} fuente={f.texto} />
                  </View>
                ))}
              </View>
            </View>
          )}
          {s.pendientes.supuestos.length > 0 && (
            <View>
              {sub(s.pendientes.tituloSupuestos)}
              <Lineas lineas={s.pendientes.supuestos} f={f} c={c} etiquetas={et} tam={9.5} separacion={6} />
            </View>
          )}
        </View>
      ))}
    </Document>
  );
}

function Portada({ d, f, pie }: { d: DatosManual; f: FuentesPdf; pie: ReactNode }) {
  const color = d.textoSobrePrincipal;
  const largo = Math.max(...d.marca.split(/\s+/).map((x) => x.length), d.marca.length / 3, 1);
  const tam = Math.round(Math.max(30, Math.min(72, ANCHO_UTIL / (largo * 0.62))));
  return (
    <Page size="LETTER" style={{ backgroundColor: d.colores.principal, color, padding: MARGEN, paddingBottom: 64, fontFamily: f.texto }}>
      <Text style={{ fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase' }}>{d.titulo}</Text>
      <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: tam, lineHeight: 1.05, marginTop: 120 }}>{d.marca}</Text>
      <View style={{ width: 64, height: 6, backgroundColor: d.colores.acento, marginTop: 20 }} />
      {d.eslogan && <Text style={{ fontSize: 18, marginTop: 18 }}>{d.eslogan}</Text>}
      <View style={{ marginTop: 'auto' }}>
        <Text style={{ fontSize: 9, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 6 }}>{d.etiquetas.contenido}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {d.contenido.map((x, i) => <Text key={x} style={{ width: '50%', fontSize: 10, lineHeight: 1.5 }}>{String(i + 1).padStart(2, '0')}  {x}</Text>)}
        </View>
        {d.nota && (
          <View style={{ backgroundColor: d.colores.neutro_claro, borderRadius: 4, padding: 10, marginTop: 16 }}>
            <Text style={{ fontSize: 9.5, lineHeight: 1.4, color: d.colores.neutro_oscuro }}>{d.nota}</Text>
          </View>
        )}
        <Text style={{ fontSize: 10, marginTop: 16 }}>{[d.preparadoPor, d.fecha].filter(Boolean).join(' · ')}</Text>
      </View>
      {pie}
    </Page>
  );
}

function Radar({ valores, color, f, c }: { valores: { id: string; nombre: string; valor: number }[]; color: string; f: FuentesPdf; c: ReturnType<typeof tinta> }) {
  const lado = 230, centro = lado / 2, r = 72;
  const n = valores.length;
  const punto = (i: number, e: number) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [centro + Math.cos(ang) * r * e, centro + Math.sin(ang) * r * e] as const;
  };
  const poligono = (escalas: number[]) => escalas.map((e, i) => punto(i, e).join(',')).join(' ');
  return (
    <View style={{ width: lado, height: lado }}>
      <Svg width={lado} height={lado} viewBox={`0 0 ${lado} ${lado}`}>
        {[0.25, 0.5, 0.75, 1].map((e) => <Polygon key={e} points={poligono(valores.map(() => e))} fill="none" stroke="#CCCCCC" strokeWidth={e === 0.5 ? 0.9 : 0.5} />)}
        {valores.map((_, i) => { const [x, y] = punto(i, 1); return <LineaSvg key={i} x1={centro} y1={centro} x2={x} y2={y} stroke="#CCCCCC" strokeWidth={0.5} />; })}
        <Polygon points={poligono(valores.map((v) => Math.max(0.02, v.valor / 100)))} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={1.5} />
        {valores.map((v, i) => { const [x, y] = punto(i, Math.max(0.02, v.valor / 100)); return <Circle key={v.id} cx={x} cy={y} r={2.5} fill={color} />; })}
      </Svg>
      {valores.map((v, i) => {
        const [x, y] = punto(i, 1.32);
        return (
          <View key={v.id} style={{ position: 'absolute', left: x - 40, top: y - 10, width: 80 }}>
            <Text style={{ fontFamily: f.texto, fontSize: 8, textAlign: 'center', color: c.texto }}>{v.nombre}</Text>
            <Text style={{ fontFamily: f.texto, fontWeight: f.pesoNegrita, fontSize: 8, textAlign: 'center', color: c.texto }}>{v.valor}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Pares({ pares, muestra, f, c, tachado = false }: { pares: ParManual[]; muestra: string; f: FuentesPdf; c: ReturnType<typeof tinta>; tachado?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      {pares.map((p, i) => (
        <View key={i} wrap={false} style={{ width: (ANCHO_UTIL - 12) / 2, marginTop: 8 }}>
          <View style={{ backgroundColor: p.hexFondo, borderRadius: 4, borderWidth: 0.5, borderColor: '#BBBBBB', paddingVertical: 14, paddingHorizontal: 12 }}>
            <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 16, color: p.hexTexto }}>{muestra}</Text>
            <Text style={{ fontFamily: f.texto, fontSize: 10, color: p.hexTexto, marginTop: 2 }}>{p.texto} / {p.fondo}</Text>
            {tachado && <View style={{ position: 'absolute', left: 8, right: 8, top: '50%', height: 1.5, backgroundColor: '#8A1C1C' }} />}
          </View>
          <Text style={{ fontFamily: f.texto, fontSize: 8.5, marginTop: 3, color: c.texto }}>{p.ratio}:1 · {p.nivel}</Text>
        </View>
      ))}
    </View>
  );
}
