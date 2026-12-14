// Lee una imagen en el navegador: miniatura pequeña (para no llenar localStorage) y colores dominantes.
import { extraerColoresDominantes } from '../../engine/extraerColores';

const cargar = (archivo: File) => new Promise<HTMLImageElement>((ok, mal) => {
  const url = URL.createObjectURL(archivo);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); ok(img); };
  img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('imagen')); };
  img.src = url;
});

function dibujar(img: HTMLImageElement, lado: number) {
  const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * escala));
  c.height = Math.max(1, Math.round(img.naturalHeight * escala));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return { c, ctx };
}

export async function leerImagen(archivo: File): Promise<{ miniatura: string; colores: string[] }> {
  const img = await cargar(archivo);
  const muestra = dibujar(img, 96);
  const colores = extraerColoresDominantes(muestra.ctx.getImageData(0, 0, muestra.c.width, muestra.c.height).data, 6);
  const mini = dibujar(img, 160);
  // Fondo blanco para PNG con transparencia (el JPEG no la admite).
  const fondo = document.createElement('canvas');
  fondo.width = mini.c.width; fondo.height = mini.c.height;
  const fctx = fondo.getContext('2d')!;
  fctx.fillStyle = '#FFFFFF'; fctx.fillRect(0, 0, fondo.width, fondo.height); fctx.drawImage(mini.c, 0, 0);
  return { miniatura: fondo.toDataURL('image/jpeg', 0.72), colores };
}

/** Logo del consultor: PNG con transparencia, de máximo 480 × 160 px, para el pie de los PDF y del board. */
export async function leerLogo(archivo: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(archivo.type)) throw new Error('tipo');
  const img = await cargar(archivo);
  const ancho = img.naturalWidth || 480, alto = img.naturalHeight || 160;
  const escala = Math.min(1, 480 / ancho, 160 / alto);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(ancho * escala));
  c.height = Math.max(1, Math.round(alto * escala));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}
