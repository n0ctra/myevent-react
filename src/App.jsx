import { Route, Routes } from 'react-router';
import { useAuth } from './context/useAuth';
import Layout from './components/Layout';
import RutaPrivada from './components/RutaPrivada';
import Inicio from './pages/Inicio';
import Acceso from './pages/Acceso';
import DetalleEvento from './pages/DetalleEvento';
import MisEventos from './pages/MisEventos';
import EditorEvento from './pages/EditorEvento';
import MisReservas from './pages/MisReservas';
import DetalleReserva from './pages/DetalleReserva';
import NoEncontrada from './pages/NoEncontrada';

/**
 * Mapa de rutas
 *   /                          Cartelera (pública, ?q= y ?cat= opcionales)
 *   /eventos/:id               Detalle de un evento (pública; RLS decide qué fila se ve)
 *   /acceso                    Ingreso / registro (pública)
 *   /mis-eventos               Panel CRUD del organizador (privada)
 *   /mis-eventos/nuevo         Crear evento (privada)
 *   /mis-eventos/:id/editar    Editar evento (privada, dinámica)
 *   /mis-reservas              Reservas de la cuenta (privada)
 *   /mis-reservas/:id          Detalle de una reserva (privada, dinámica; RLS)
 *   *                          Página no encontrada
 */
export default function App() {
  const { user } = useAuth();
  // La clave con la cuenta fuerza un estado nuevo si cambia el usuario.
  const cuenta = user?.id ?? 'anonimo';

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Inicio key={cuenta} />} />
        <Route path="/eventos/:id" element={<DetalleEvento />} />
        <Route path="/acceso" element={<Acceso />} />
        {/* El guardián decide si llega a montarse cada página privada. */}
        <Route element={<RutaPrivada />}>
          <Route path="/mis-eventos" element={<MisEventos key={cuenta} />} />
          <Route path="/mis-eventos/nuevo" element={<EditorEvento key={`nuevo-${cuenta}`} />} />
          <Route path="/mis-eventos/:id/editar" element={<EditorEvento key={`editar-${cuenta}`} />} />
          <Route path="/mis-reservas" element={<MisReservas key={cuenta} />} />
          <Route path="/mis-reservas/:id" element={<DetalleReserva key={cuenta} />} />
        </Route>
        <Route path="*" element={<NoEncontrada />} />
      </Routes>
    </Layout>
  );
}
