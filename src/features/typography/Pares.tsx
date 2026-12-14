// Tres pares tipográficos con vista previa en español, la escala de tamaños y las reglas de uso.
import { useProyecto, useT } from '../../app/contexto';
import { idsSupuestos } from '../../engine/defaults';
import { FRASE_PRUEBA } from '../../engine/typography';
import { useApp } from '../../store/store';
import { Aviso, Boton, Tarjeta } from '../../ui/componentes';
import { IconoCheck } from '../../ui/Iconos';
import type { ParTipografico } from '../../types';
import { Razones } from '../color-lab/Propuestas';
import { pesoTitulo, pilaFuente, useFuentesPar } from './cargarFuentes';

const DOYLE_BOTTOMLEY = 'https://orca.cardiff.ac.uk/2571';

export function Pares() {
  const t = useT();
  const { analisis } = useProyecto();
  const { pares, activo } = analisis.tipografia;
  const lista = pares.some((p) => p.id === activo.id) ? pares : [...pares, activo];
  return (
    <ul className="grid gap-4 lg:grid-cols-3" aria-label={t('tipografia.pares.titulo')}>
      {lista.map((p) => <TarjetaPar key={p.id} par={p} elegido={p.id === activo.id} />)}
    </ul>
  );
}

function TarjetaPar({ par, elegido }: { par: ParTipografico; elegido: boolean }) {
  const t = useT();
  const { proyecto, analisis } = useProyecto();
  const elegir = useApp((s) => s.elegirTipografia);
  const estado = useFuentesPar(par);
  const c = analisis.color.activa.colores;
  const supuestas = idsSupuestos(analisis.efectivas);
  const titulo = { fontFamily: pilaFuente(par.titulos), fontWeight: pesoTitulo(par.titulos) };
  const texto = { fontFamily: pilaFuente(par.texto) };
  return (
    <Tarjeta as="li" className={`flex flex-col ${elegido ? 'ring-2 ring-acento' : ''}`}>
      <p className="font-medium text-texto-suave">{t(`tipografia.tipo.${par.tipo}`)}</p>
      <h3 className="mt-1 text-lg font-semibold">{par.titulos} + {par.texto}</h3>
      <p>{t('tipografia.titulos', { fuente: par.titulos })} · {t('tipografia.texto', { fuente: par.texto })}</p>
      <p className="text-texto-suave">{t('tipografia.caracter', { caracter: par.caracter })}</p>

      {/* Vista previa sobre los neutros de la paleta activa: el par de texto recomendado (criterio 3). */}
      <div lang="es" className="mt-3 rounded-lg border border-borde-suave p-4" style={{ backgroundColor: c.neutro_claro, color: c.neutro_oscuro }}>
        <p style={{ ...titulo, fontSize: 31, lineHeight: 1.15 }}>{proyecto.nombre || t('tipografia.titulos', { fuente: par.titulos })}</p>
        <p className="mt-2" style={{ ...titulo, fontSize: 20, lineHeight: 1.3 }}>{FRASE_PRUEBA}</p>
        <p className="mt-3" style={{ ...texto, fontSize: 16, lineHeight: 1.5 }}>{FRASE_PRUEBA}</p>
        <p className="mt-2" style={{ ...texto, fontSize: 16, lineHeight: 1.5 }}>
          {t('tipografia.muestraParrafo')} <strong style={{ fontWeight: 700 }}>{FRASE_PRUEBA}</strong>
        </p>
      </div>
      {estado === 'cargando' && <p role="status" className="mt-2 text-texto-suave">{t('tipografia.cargando')}</p>}
      {estado === 'error' && <div className="mt-2"><Aviso tipo="aviso">{t('tipografia.error')}</Aviso></div>}

      <Razones razones={par.razones} supuestas={supuestas} volver="tipografia" />
      <div className="mt-auto pt-3">
        <Boton variante={elegido ? 'secundario' : 'primario'} aria-pressed={elegido} onClick={() => elegir(proyecto.id, par)}>
          {elegido && <IconoCheck className="text-exito" />}
          {elegido ? t('tipografia.elegido') : t('tipografia.elegir')}
          <span className="sr-only"> ({t('tipografia.parNombre', { titulos: par.titulos, texto: par.texto })})</span>
        </Boton>
      </div>
    </Tarjeta>
  );
}

export function Escala() {
  const t = useT();
  const { analisis } = useProyecto();
  const { escala, activo, mayor } = analisis.tipografia;
  const pasos = [...escala].reverse();
  return (
    <div className="space-y-3">
      <p className="max-w-3xl text-texto-suave">{t('tipografia.escala.intro')}</p>
      {mayor && <Aviso>{t('tipografia.escala.mayor')}</Aviso>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-borde-fuerte">
              <th scope="col" className="py-2 pr-4">{t('tipografia.escala.uso')}</th>
              <th scope="col" className="py-2 pr-4">{t('tipografia.escala.pantalla')}</th>
              <th scope="col" className="py-2 pr-4">{t('tipografia.escala.impreso')}</th>
              <th scope="col" className="py-2"><span className="sr-only">{FRASE_PRUEBA}</span></th>
            </tr>
          </thead>
          <tbody>
            {pasos.map((p) => {
              const esTitulo = p.id !== 'cuerpo';
              const fuente = esTitulo ? activo.titulos : activo.texto;
              return (
                <tr key={p.id} className="border-b border-borde-suave align-middle">
                  <th scope="row" className="py-2 pr-4 font-medium">{t(`tipografia.escala.paso.${p.id}`)}</th>
                  <td className="py-2 pr-4 tabular-nums">{p.px} px</td>
                  <td className="py-2 pr-4 tabular-nums">{String(p.pt).replace('.', ',')} pt</td>
                  <td className="py-2" aria-hidden="true">
                    <span lang="es" style={{ fontFamily: pilaFuente(fuente), fontWeight: esTitulo ? pesoTitulo(fuente) : 400, fontSize: p.px, lineHeight: 1.2 }}>Ññ Áá ¿¡</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Reglas() {
  const t = useT();
  return (
    <div className="space-y-3">
      <ul className="max-w-3xl list-disc space-y-1 pl-5">
        <li>{t('tipografia.reglas.dosFamilias')}</li>
        <li>{t('tipografia.reglas.pesos')}</li>
        <li>{t('tipografia.reglas.vestir')} <a href={DOYLE_BOTTOMLEY} target="_blank" rel="noreferrer">{t('tipografia.reglas.vestirFuente')}</a></li>
        <li>{t('tipografia.reglas.licencia')}</li>
      </ul>
      <div className="max-w-3xl"><Aviso tipo="aviso">{t('tipografia.reglas.canva')}</Aviso></div>
    </div>
  );
}
