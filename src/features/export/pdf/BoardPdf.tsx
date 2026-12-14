// Brand board en PDF de una página: la misma imagen de 1920 × 1080 del PNG, en una hoja de 16:9 (960 × 540 pt).
// El pie del consultor ya va dentro del board.
import { Document, Image, Page } from '@react-pdf/renderer';

export function BoardPdf({ imagen, titulo, autor }: { imagen: string; titulo: string; autor: string }) {
  return (
    <Document title={titulo} author={autor} creator="Brújula de Marca" producer="Brújula de Marca" language="es">
      <Page size={[960, 540]} style={{ padding: 0 }}>
        <Image src={imagen} style={{ width: 960, height: 540 }} />
      </Page>
    </Document>
  );
}
