// Modo Guiado: la marca va tomando forma a la derecha mientras se responde.
import { useProyecto, useT } from '../../app/contexto';
import { emocionPorId, nichoPorId, preguntaPorId } from '../../data';
import { valorDe } from '../../engine/recorrido';
import { Tarjeta } from '../../ui/componentes';
import type { ValorCliente, ValorNicho, ValorSiNo, ValorUnicidad, ValorValores } from '../../types';

export function VistaPrevia() {
  const t = useT();
  const { proyecto } = useProyecto();
  const r = proyecto.respuestas;
  const v = <T,>(id: string) => valorDe(r, id) as T | undefined;
  const nicho = nichoPorId.get(proyecto.nicho);
  const frase = v<ValorNicho>('A2')?.frase;
  const proposito = v<string>('B1');
  const valores = Object.keys(v<ValorValores>('B5') ?? {}).map((id) => preguntaPorId.get('B5')?.opciones?.find((o) => o.id === id)?.etiqueta ?? id);
  const palabras = v<ValorSiNo>('E3');
  const etq = (id: string) => preguntaPorId.get('E3')?.opciones?.find((o) => o.id === id)?.etiqueta ?? id;
  const emociones = (v<string[]>('F1') ?? []).map((id) => emocionPorId.get(id)?.etiqueta ?? id);
  const cliente = v<ValorCliente>('C1')?.texto;
  const unicidad = v<ValorUnicidad>('D4');
  const hayAlgo = proposito || valores.length || palabras?.si.length || emociones.length || cliente || frase;
  const Fila = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
    <div><dt className="font-semibold text-texto-suave">{titulo}</dt><dd className="m-0">{children}</dd></div>
  );
  const Etiquetas = ({ items }: { items: string[] }) => <ul className="mt-1 flex flex-wrap gap-1.5">{items.map((x) => <li key={x} className="rounded-full bg-superficie-2 px-3 py-0.5">{x}</li>)}</ul>;
  return (
    <Tarjeta as="section">
      <h2 className="text-lg font-semibold">{t('vistaPrevia.titulo')}</h2>
      <p className="mt-3 text-2xl font-semibold leading-tight">{proyecto.nombre || t('inicio.sinNombre')}</p>
      <p className="text-texto-suave">{[nicho?.nombreCorto, frase].filter(Boolean).join(' · ')}</p>
      {!hayAlgo ? <p className="mt-4 text-texto-suave">{t('vistaPrevia.vacia')}</p> : (
        <dl className="mt-4 space-y-3">
          {proposito && <Fila titulo={t('vistaPrevia.proposito')}>{proposito}</Fila>}
          {valores.length > 0 && <Fila titulo={t('vistaPrevia.valores')}><Etiquetas items={valores} /></Fila>}
          {!!palabras?.si.length && <Fila titulo={t('vistaPrevia.palabras')}><Etiquetas items={palabras.si.map(etq)} /></Fila>}
          {!!palabras?.no.length && <Fila titulo={t('vistaPrevia.nunca')}><Etiquetas items={palabras.no.map(etq)} /></Fila>}
          {emociones.length > 0 && <Fila titulo={t('vistaPrevia.emociones')}><Etiquetas items={emociones} /></Fila>}
          {cliente && <Fila titulo={t('vistaPrevia.cliente')}>{cliente}</Fila>}
          {unicidad?.categoria && unicidad?.diferencia && <Fila titulo={t('vistaPrevia.unicidad')}>«Somos la única marca de {unicidad.categoria} que {unicidad.diferencia}».</Fila>}
        </dl>
      )}
    </Tarjeta>
  );
}
