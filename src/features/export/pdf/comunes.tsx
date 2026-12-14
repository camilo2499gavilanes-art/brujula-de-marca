// Piezas comunes de los PDF (react-pdf): fuentes, colores de lectura, pie con el consultor y marcas de supuesto/pendiente.
import { Image, Text, View } from '@react-pdf/renderer';
import type { Style } from '@react-pdf/types';
import { contraste } from '../../../engine/contrast';
import type { Linea, MarcaLinea } from '../manual';

/** Familias ya registradas en react-pdf y sus pesos. Sin fuentes de marca, Helvetica (incluida en todo lector de PDF). */
export interface FuentesPdf { titulos: string; texto: string; pesoTitulos: number; pesoNegrita: number }
export const HELVETICA: FuentesPdf = { titulos: 'Helvetica', texto: 'Helvetica', pesoTitulos: 700, pesoNegrita: 700 };

export const BLANCO = '#FFFFFF';
const GRIS_TEXTO = '#1F1F1F';
const GRIS_SUAVE = '#555555';

/** Colores de lectura sobre blanco: el neutro oscuro de la marca si se lee bien; si no, un gris casi negro. */
export function tinta(colores: Record<string, string>) {
  const fuerte = contraste(colores.neutro_oscuro, BLANCO) >= 7 ? colores.neutro_oscuro : GRIS_TEXTO;
  const acento = [colores.principal, colores.secundario, colores.acento, colores.neutro_oscuro].find((c) => contraste(c, BLANCO) >= 4.5) ?? fuerte;
  return { texto: fuerte, suave: GRIS_SUAVE, titulo: acento, linea: colores.principal };
}

export const ANCHO_CARTA = 612;
export const MARGEN = 54;

export function Pie({ consultor, logo, marca, pagina, color, fuente }: { consultor: string; logo?: string; marca: string; pagina: string; color: string; fuente: string }) {
  return (
    <View fixed style={{ position: 'absolute', left: MARGEN, right: MARGEN, bottom: 24, height: 24, flexDirection: 'row', alignItems: 'center', fontFamily: fuente, fontSize: 8, color }}>
      {logo && <Image src={logo} style={{ height: 22, maxWidth: 84, objectFit: 'contain', marginRight: 8, backgroundColor: BLANCO, padding: 2, borderRadius: 3 }} />}
      <Text style={{ flexGrow: 1 }}>{[consultor || 'Brújula de Marca', marca].filter(Boolean).join(' · ')}</Text>
      <Text render={({ pageNumber, totalPages }) => pagina.replace('{n}', String(pageNumber)).replace('{total}', String(totalPages))} />
    </View>
  );
}

/** Píldora "Supuesto" o "Pendiente" junto a una línea. Lleva texto: el color nunca va solo. */
export function Marca({ marca, etiquetas, fuente }: { marca: MarcaLinea; etiquetas: { supuesto: string; pendiente: string }; fuente: string }) {
  const color = marca === 'supuesto' ? '#7A4B00' : '#8A1C1C';
  return (
    <Text style={{ fontFamily: fuente, fontSize: 7.5, color, borderWidth: 0.75, borderColor: color, borderRadius: 6, paddingHorizontal: 4, paddingTop: 1.5, paddingBottom: 0.5, marginLeft: 6, textTransform: 'uppercase', letterSpacing: 0.6 }}>
      {etiquetas[marca]}
    </Text>
  );
}

export function Etiqueta({ children, color, fuente, style }: { children: string; color: string; fuente: string; style?: Style }) {
  return <Text style={{ fontFamily: fuente, fontSize: 8, letterSpacing: 0.6, textTransform: 'uppercase', color, ...style }}>{children}</Text>;
}

/** Lista de líneas con etiqueta, texto y marca de supuesto o pendiente. */
export function Lineas({ lineas, f, c, etiquetas, tam = 11, separacion = 10 }: {
  lineas: Linea[]; f: FuentesPdf; c: ReturnType<typeof tinta>; etiquetas: { supuesto: string; pendiente: string }; tam?: number; separacion?: number;
}) {
  return (
    <View>
      {lineas.filter((l) => l.texto).map((l, i) => (
        <View key={i} wrap={false} style={{ marginTop: l.etiqueta || i === 0 ? separacion : 3 }}>
          {l.etiqueta && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
              <Etiqueta color={c.suave} fuente={f.texto}>{l.etiqueta}</Etiqueta>
              {l.marca && <Marca marca={l.marca} etiquetas={etiquetas} fuente={f.texto} />}
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Text style={{ fontFamily: f.texto, fontSize: tam, lineHeight: 1.45, color: l.marca === 'pendiente' ? c.suave : c.texto, flexShrink: 1 }}>{l.texto}</Text>
            {!l.etiqueta && l.marca && <Marca marca={l.marca} etiquetas={etiquetas} fuente={f.texto} />}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Título de sección con número, filete en el color principal e introducción. */
export function Encabezado({ numero, titulo, intro, f, c }: { numero: number; titulo: string; intro: string; f: FuentesPdf; c: ReturnType<typeof tinta> }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ fontFamily: f.texto, fontSize: 9, color: c.suave, letterSpacing: 0.6 }}>{String(numero).padStart(2, '0')}</Text>
      <Text style={{ fontFamily: f.titulos, fontWeight: f.pesoTitulos, fontSize: 24, lineHeight: 1.15, color: c.titulo, marginTop: 4 }}>{titulo}</Text>
      <View style={{ width: 48, height: 4, backgroundColor: c.linea, marginTop: 10, marginBottom: 10 }} />
      <Text style={{ fontFamily: f.texto, fontSize: 10.5, lineHeight: 1.45, color: c.suave }}>{intro}</Text>
    </View>
  );
}

/** Muestra de color con borde fino, para que los claros se vean sobre el blanco. */
export function Swatch({ hex, ancho, alto, radio = 3 }: { hex: string; ancho: number | string; alto: number; radio?: number }) {
  return <View style={{ width: ancho, height: alto, backgroundColor: hex, borderRadius: radio, borderWidth: 0.5, borderColor: '#BBBBBB' }} />;
}
