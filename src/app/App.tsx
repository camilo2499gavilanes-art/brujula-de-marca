import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Layout } from './Layout';
import { NoEncontrado, ProyectoLayout } from './ProyectoLayout';
import { Ajustes } from './Ajustes';
import { Fase2 } from './Fase2';
import { Inicio } from '../features/projects/Inicio';
import { Configuracion } from '../features/projects/Configuracion';
import { Cuestionario, IrAPrimeraPendiente } from '../features/questionnaire/Cuestionario';
import { Diagnostico } from '../features/diagnosis/Diagnostico';
import { Exportar } from '../features/export/Exportar';
import { TipografiaVoz } from '../features/typography/TipografiaVoz';
import { LaboratorioColor } from '../features/color-lab/LaboratorioColor';

// HashRouter: funciona en GitHub Pages y abriendo el archivo sin servidor que reescriba rutas.
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="nuevo" element={<Configuracion />} />
          <Route path="ajustes" element={<Ajustes />} />
          <Route path="p/:id" element={<ProyectoLayout />}>
            <Route index element={<Navigate to="preguntas" replace />} />
            <Route path="configuracion" element={<Configuracion />} />
            <Route path="preguntas" element={<IrAPrimeraPendiente />} />
            <Route path="preguntas/:pid" element={<Cuestionario />} />
            <Route path="diagnostico" element={<Diagnostico />} />
            <Route path="color" element={<LaboratorioColor />} />
            <Route path="tipografia" element={<TipografiaVoz />} />
            <Route path="kit" element={<Fase2 pantalla="kit" />} />
            <Route path="exportar" element={<Exportar />} />
          </Route>
          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
