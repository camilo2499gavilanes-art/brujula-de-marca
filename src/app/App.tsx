import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { Layout } from './Layout';
import { NoEncontrado, ProyectoLayout } from './ProyectoLayout';
import { Ajustes } from './Ajustes';
import { Inicio } from '../features/projects/Inicio';
import { Configuracion } from '../features/projects/Configuracion';
import { Comparar } from '../features/projects/Comparar';
import { Calibracion } from '../features/calibracion/Calibracion';
import { ClienteGracias, ClienteInvitacion, ClienteLayout } from '../features/cliente/Cliente';
import { EnlaceCliente, RecibirRespuestas } from '../features/cliente/Consultor';
import { Cuestionario, IrAPrimeraPendiente } from '../features/questionnaire/Cuestionario';
import { Diagnostico } from '../features/diagnosis/Diagnostico';
import { Exportar } from '../features/export/Exportar';
import { TipografiaVoz } from '../features/typography/TipografiaVoz';
import { LaboratorioColor } from '../features/color-lab/LaboratorioColor';
import { Kit } from '../features/kit/Kit';

// HashRouter: funciona en GitHub Pages y abriendo el archivo sin servidor que reescriba rutas.
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="nuevo" element={<Configuracion />} />
          <Route path="ajustes" element={<Ajustes />} />
          <Route path="comparar" element={<Comparar />} />
          <Route path="calibracion" element={<Calibracion />} />
          <Route path="respuestas/:datos" element={<RecibirRespuestas />} />
          <Route path="cliente/:datos" element={<ClienteInvitacion />} />
          <Route path="c/:id" element={<ClienteLayout />}>
            <Route index element={<IrAPrimeraPendiente />} />
            <Route path="listo" element={<ClienteGracias />} />
            <Route path=":pid" element={<Cuestionario />} />
          </Route>
          <Route path="p/:id" element={<ProyectoLayout />}>
            <Route index element={<Navigate to="preguntas" replace />} />
            <Route path="configuracion" element={<Configuracion />} />
            <Route path="preguntas" element={<IrAPrimeraPendiente />} />
            <Route path="preguntas/:pid" element={<Cuestionario />} />
            <Route path="diagnostico" element={<Diagnostico />} />
            <Route path="color" element={<LaboratorioColor />} />
            <Route path="tipografia" element={<TipografiaVoz />} />
            <Route path="kit" element={<Kit />} />
            <Route path="exportar" element={<Exportar />} />
            <Route path="cliente" element={<EnlaceCliente />} />
          </Route>
          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
