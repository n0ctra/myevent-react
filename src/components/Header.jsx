import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { useAuth } from '../context/useAuth';
import { borrarFavoritos } from '../hooks/useFavoritos';
import styles from './Header.module.css';

export default function Header() {
  const { sesion, user, perfil, esOrganizador, cerrarSesion } = useAuth();
  const [pendiente, setPendiente] = useState(false);
  const [error, setError] = useState('');

  // isActive lo calcula React Router; NavLink añade aria-current="page".
  const clase = ({ isActive }) => (isActive ? `${styles.enlace} ${styles.activo}` : styles.enlace);

  async function cerrar() {
    const idCuentaAnterior = user?.id; // se conserva antes de pedir el cierre
    setError('');
    setPendiente(true);
    try {
      await cerrarSesion();
      // Solo después de confirmar el cierre se descartan los datos locales de esa cuenta.
      borrarFavoritos(idCuentaAnterior);
      // La ruta privada reacciona sola al cambio real de sesión.
    } catch {
      setError('No se pudo cerrar la sesión. Vuelve a intentarlo.');
    } finally {
      setPendiente(false);
    }
  }

  return (
    <header className="sticky top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Link to="/" className="flex items-center gap-3 order-1">
          <span className="font-display text-xl font-bold text-on-surface">
            MyEvent{' '}
            <span className="text-primary font-normal text-sm align-middle ml-1 px-2 py-0.5 rounded-full bg-surface-container-high">
              Tech
            </span>
          </span>
        </Link>

        <nav aria-label="Principal" className={`${styles.menu} order-3 md:order-2 w-full md:w-auto md:mr-auto`}>
          <NavLink to="/" end className={clase}>
            Cartelera
          </NavLink>
          {sesion && esOrganizador && (
            <NavLink to="/mis-eventos" className={clase}>
              Mis eventos
            </NavLink>
          )}
          {sesion && (
            <NavLink to="/mis-reservas" className={clase}>
              Mis reservas
            </NavLink>
          )}
        </nav>

        {/* Mientras se comprueba la sesión no se ofrecen acciones contradictorias. */}
        <div className="flex items-center gap-2 order-2 md:order-3">
          {sesion === undefined ? (
            <span role="status" className="text-sm text-on-surface-variant">
              Comprobando sesión…
            </span>
          ) : sesion ? (
            <>
              {esOrganizador && (
                <Link
                  to="/mis-eventos/nuevo"
                  className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm text-white bg-primary hover:bg-primary-container rounded-full transition-all"
                >
                  Crear evento
                </Link>
              )}
              <span className="hidden lg:inline text-sm text-on-surface-variant max-w-[12rem] truncate">
                Hola, {perfil?.name || user.email}
              </span>
              <button
                type="button"
                onClick={cerrar}
                disabled={pendiente}
                className="inline-flex items-center justify-center px-4 py-2 text-sm text-on-surface-variant hover:bg-surface-container-high rounded-full transition-all disabled:opacity-60"
              >
                {pendiente ? 'Cerrando…' : 'Cerrar sesión'}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/acceso"
                className="px-4 py-2 text-sm text-on-surface-variant hover:bg-surface-container-high rounded-full transition-all"
              >
                Iniciar sesión
              </Link>
              <Link
                to="/acceso?modo=registro"
                className="px-4 py-2 text-sm text-white bg-primary hover:bg-primary-container rounded-full transition-all"
              >
                Registrarse
              </Link>
            </>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pb-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </header>
  );
}
