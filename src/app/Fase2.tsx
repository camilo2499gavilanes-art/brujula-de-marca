import { useT } from './contexto';
import { Aviso, BotonLink, Titulo } from '../ui/componentes';

export function Fase2({ pantalla }: { pantalla: 'color' | 'tipografia' | 'kit' }) {
  const t = useT();
  return (
    <div className="max-w-2xl">
      <Titulo>{t(`fase2.${pantalla}`)}</Titulo>
      <div className="mt-6"><Aviso>{t('fase2.texto')}</Aviso></div>
      <BotonLink to="../diagnostico" variante="primario" className="mt-6">{t('pasos.diagnostico')}</BotonLink>
    </div>
  );
}
