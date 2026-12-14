// Brief de logo en PDF de una página (tamaño carta), con el aviso de revisar parecidos y antecedentes en la SIC.
import { Document, Link, Page, Text, View } from '@react-pdf/renderer';
import type { BriefLogo } from '../../../types';
import { BLANCO, Etiqueta, MARGEN, Pie, Swatch, tinta, type FuentesPdf } from './comunes';

export interface DatosBriefPdf {
  brief: BriefLogo;
  titulo: string;
  secciones: Record<'comunicar' | 'tipo' | 'estilo' | 'colores' | 'tipografia' | 'evitar' | 'aplicaciones' | 'aviso', string>;
  tipo: string;
  colores: Record<string, string>;
  /** Neutro que se lee sobre el color principal. */
  sobrePrincipal: string;
  consultor: string;
  logo?: string;
  marca: string;
  pagina: string;
  fecha: string;
  urlSic: string;
}

export function BriefPdf({ datos: d, fuentes: f }: { datos: DatosBriefPdf; fuentes: FuentesPdf }) {
  const c = tinta(d.colores);
  const b = d.brief;
  const bloque = (titulo: string, items: string[]) => (
    <View style={{ marginTop: 10 }} wrap={false}>
      <Etiqueta color={c.suave} fuente={f.texto}>{titulo}</Etiqueta>
      {items.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', marginTop: 2.5 }}>
          <Text style={{ fontSize: 9, width: 9 }}>-</Text>
          <Text style={{ fontSize: 9, lineHeight: 1.38, flexShrink: 1 }}>{x}</Text>
        </View>
      ))}
    </View>
  );
  return (
    <Document title={d.titulo} author={d.consultor || 'Brújula de Marca'} creator="Brújula de Marca" producer="Brújula de Marca" language="es">
      <Page size="LETTER" style={{ paddingBottom: 60, backgroundColor: BLANCO, color: c.texto, fontFamily: f.texto }}>
        <View style={{ backgroundColor: d.colores.principal, color: d.sobrePrincipal, paddingHorizontal: MARGEN, paddingTop: 34, paddingBottom: 20 }}>
          <Text style={{ fontSize: 9, letterSpacing: 0.6, textTransform: 'uppercase' }}>{d.secciones.tipo}: {d.tipo}</Text>
          <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 24, marginTop: 6 }}>{d.titulo}</Text>
          <Text style={{ fontSize: 9, marginTop: 4 }}>{d.fecha}</Text>
        </View>
        <View style={{ paddingHorizontal: MARGEN, paddingTop: 6 }}>
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flexGrow: 1, flexBasis: 0 }}>
              {bloque(d.secciones.comunicar, b.comunicar)}
              {bloque(d.secciones.tipo, [d.tipo, ...b.razonesTipo.map((r) => r.texto)])}
              {bloque(d.secciones.estilo, b.estilo)}
            </View>
            <View style={{ flexGrow: 1, flexBasis: 0, marginLeft: 18 }}>
              <View style={{ marginTop: 10 }} wrap={false}>
                <Etiqueta color={c.suave} fuente={f.texto}>{d.secciones.colores}</Etiqueta>
                <View style={{ flexDirection: 'row', marginTop: 4 }}>
                  {b.colores.map((x, i) => (
                    <View key={x.rol} style={{ flexGrow: 1, flexBasis: 0, marginLeft: i ? 6 : 0 }}>
                      <Swatch hex={x.hex} ancho="100%" alto={34} />
                      <Text style={{ fontSize: 8, marginTop: 2 }}>{x.nombre}</Text>
                      <Text style={{ fontSize: 8, color: c.suave }}>{x.hex}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={{ marginTop: 10 }} wrap={false}>
                <Etiqueta color={c.suave} fuente={f.texto}>{d.secciones.tipografia}</Etiqueta>
                <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 16, marginTop: 3 }}>{b.tipografia.titulos}</Text>
                <Text style={{ fontSize: 10, marginTop: 1 }}>{b.tipografia.texto}</Text>
              </View>
              {bloque(d.secciones.evitar, b.evitar)}
              {b.aplicaciones.length > 0 && bloque(d.secciones.aplicaciones, b.aplicaciones)}
            </View>
          </View>
          <View style={{ marginTop: 14, borderWidth: 1, borderColor: '#7A4B00', borderRadius: 4, padding: 9 }} wrap={false}>
            <Text style={{ fontFamily: f.texto, fontWeight: f.pesoNegrita, fontSize: 9.5 }}>{d.secciones.aviso}</Text>
            <Text style={{ fontSize: 9, lineHeight: 1.4, marginTop: 2 }}>{b.aviso}</Text>
            <Link src={d.urlSic} style={{ fontSize: 8, color: c.titulo, marginTop: 3 }}>{d.urlSic}</Link>
          </View>
        </View>
        <Pie consultor={d.consultor} logo={d.logo} marca={d.marca} pagina={d.pagina} color={c.suave} fuente={f.texto} />
      </Page>
    </Document>
  );
}
