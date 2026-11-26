import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getProfile, updateMyRole } from '../services/eventsService';
import { AuthContext } from './useAuth';

const SIN_CONFIGURAR = new Error('Supabase no está configurado (revisa .env.local).');

/**
 * Proveedor único de la sesión: el encabezado, el acceso y las rutas privadas
 * leen el mismo valor. Usa el mismo cliente que el CRUD (src/lib/supabase.js).
 */
export function AuthProvider({ children }) {
  // undefined: comprobando; null: sin sesión; objeto: con sesión.
  const [sesion, setSesion] = useState(supabase ? undefined : null);
  const [perfilLeido, setPerfilLeido] = useState(null); // { userId, revision, perfil }
  const [revisionPerfil, setRevisionPerfil] = useState(0);
  // true mientras se crea la cuenta y se guarda el rol: evita redirigir con el rol anterior.
  const [registrando, setRegistrando] = useState(false);

  // Efecto 1: suscripción a Supabase Auth. También informa la sesión inicial
  // (evento INITIAL_SESSION). La limpieza retira el listener (StrictMode incluido).
  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      // El callback solo comunica el dato a React; no llama otras funciones del cliente.
      setSesion(nuevaSesion);
    });
    return () => subscription.unsubscribe();
  }, []);

  const userId = sesion?.user?.id ?? null;

  // Efecto 2: leer el perfil (nombre y rol) cuando cambia la cuenta o se pide releerlo.
  useEffect(() => {
    if (!userId) return;
    let vigente = true;
    getProfile(userId)
      .then((perfil) => {
        if (vigente) setPerfilLeido({ userId, revision: revisionPerfil, perfil });
      })
      .catch(() => {
        if (vigente) setPerfilLeido({ userId, revision: revisionPerfil, perfil: null });
      });
    return () => {
      vigente = false;
    };
  }, [userId, revisionPerfil]);

  // Derivado: el perfil solo vale si pertenece a la cuenta actual.
  let perfil;
  if (sesion === undefined) perfil = undefined;
  else if (!userId) perfil = null;
  else if (registrando) perfil = undefined;
  else {
    const vigente = perfilLeido?.userId === userId && perfilLeido?.revision === revisionPerfil;
    perfil = vigente ? perfilLeido.perfil : undefined;
  }

  async function iniciarSesion(email, password) {
    if (!supabase) throw SIN_CONFIGURAR;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // No marcamos la sesión aquí: llega por onAuthStateChange.
  }

  async function registrarse(email, password, name, role = 'attendee') {
    if (!supabase) throw SIN_CONFIGURAR;
    setRegistrando(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, role },
          emailRedirectTo: window.location.origin + '/acceso',
        },
      });
      if (error) throw error;
      // Si el proyecto exige confirmar el correo, todavía no hay sesión
      // y no podemos escribir en el perfil (RLS pide auth.uid()).
      if (!data.session) return { needsConfirmation: true };

      // El perfil lo crea la base con rol 'attendee'; guardamos el rol elegido.
      if (role !== 'attendee') {
        await updateMyRole(data.session.user.id, role);
      }
      return { needsConfirmation: false };
    } finally {
      setRegistrando(false);
      setRevisionPerfil((n) => n + 1); // releer nombre y rol ya guardados
    }
  }

  async function cerrarSesion() {
    if (!supabase) return;
    // Cierra la sesión de este navegador, no la de todos los dispositivos.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  // Solo la identidad visible sale del proveedor; el SDK conserva los tokens.
  const valor = {
    sesion: sesion ? { user: sesion.user } : sesion,
    user: sesion?.user ?? null,
    perfil,
    esOrganizador: perfil?.role === 'organizer',
    iniciarSesion,
    registrarse,
    cerrarSesion,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
