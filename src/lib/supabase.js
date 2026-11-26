import { createClient } from '@supabase/supabase-js';

// Las variables se leen de .env.local (no se sube a GitHub, ver .env.example).
// La clave "anon/publishable" es pública: la seguridad real la dan la sesión
// y las políticas RLS del proyecto (organizer_id = auth.uid()).
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey)
  : null;
