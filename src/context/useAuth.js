import { createContext, useContext } from 'react';

// null aquí señala un consumidor montado fuera del proveedor.
export const AuthContext = createContext(null);

/**
 * Lee la sesión compartida. El valor tiene:
 * - sesion: undefined (comprobando) | null (sin sesión) | { user }
 * - perfil: undefined (cargando) | null (sin perfil) | { id, name, email, role }
 * - esOrganizador, iniciarSesion, registrarse, cerrarSesion
 */
export function useAuth() {
  const auth = useContext(AuthContext);
  if (auth === null) {
    throw new Error('useAuth requiere AuthProvider.');
  }
  return auth;
}
