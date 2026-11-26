import { Navigate, useSearchParams } from 'react-router';
import { useAuth } from '../context/useAuth';
import AuthPanel from '../components/AuthPanel';
import Cargando from '../components/Cargando';

/**
 * Página pública /acceso (también /acceso?modo=registro).
 * Con sesión activa redirige: organizadores a su panel, el resto a la cartelera.
 * No reutiliza un destino recibido por la URL.
 */
export default function Acceso() {
  const { sesion, perfil, esOrganizador, iniciarSesion, registrarse } = useAuth();
  const [params, setParams] = useSearchParams();
  const modo = params.get('modo') === 'registro' ? 'signup' : 'signin';

  if (sesion === undefined) return <Cargando texto="Comprobando sesión…" />;
  if (sesion) {
    if (perfil === undefined) return <Cargando texto="Cargando tu perfil…" />;
    return <Navigate to={esOrganizador ? '/mis-eventos' : '/'} replace />;
  }

  return (
    <section className="max-w-md mx-auto">
      <h1 className="sr-only">Acceso</h1>
      <AuthPanel
        mode={modo}
        onModeChange={(m) => setParams(m === 'signup' ? { modo: 'registro' } : {}, { replace: true })}
        onSignIn={iniciarSesion}
        onSignUp={registrarse}
      />
    </section>
  );
}
