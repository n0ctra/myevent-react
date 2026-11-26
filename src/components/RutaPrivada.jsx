import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../context/useAuth';
import Cargando from './Cargando';

/**
 * Guardián de la interfaz: decide si se monta la vista privada.
 * No reemplaza a las políticas RLS: la base sigue decidiendo qué filas se leen o cambian.
 */
export default function RutaPrivada() {
  const { sesion } = useAuth();

  // Evita redirigir mientras el cliente restaura la sesión.
  if (sesion === undefined) return <Cargando texto="Comprobando sesión…" />;
  if (!sesion) return <Navigate to="/acceso" replace />;
  return <Outlet />;
}
