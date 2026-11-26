import { supabase } from '../lib/supabase';
import {
  categories,
  getCategoryClass,
  getCategoryAccent,
  DEFAULT_HERO_IMAGE,
} from '../data/events';

/**
 * Servicio de datos: conoce la tabla `events`, sus columnas y el formato de
 * respuesta. Los componentes no hablan con Supabase directamente.
 *
 * Esquema real del proyecto (resumen):
 *   organizer_id (dueño, RLS), slug (obligatorio), category (enum),
 *   description (text[] = párrafos), date, location (obligatorio),
 *   unit_price, spots_total, spots_left, status (enum, por defecto 'published').
 */

const TABLE = 'events';
const COLUMNS =
  'id, slug, organizer_id, title, category, description, status, date, location, hero_image, unit_price, currency, spots_total, spots_left, created_at';

/** Convierte una fila de la base (snake_case) al modelo que usa la UI. */
export function toEvent(row) {
  const cat = categories.find((c) => c.value === row.category);
  const paragraphs = Array.isArray(row.description) ? row.description : [];
  return {
    id: row.id,
    slug: row.slug,
    ownerId: row.organizer_id,
    title: row.title,
    category: row.category,
    categoryLabel: cat ? cat.label : row.category,
    categoryClass: getCategoryClass(row.category),
    accent: getCategoryAccent(row.category),
    status: row.status,
    date: row.date,
    location: row.location,
    description: paragraphs.join('\n\n'),
    unitPrice: row.unit_price ?? 0,
    spotsTotal: row.spots_total ?? 0,
    spotsLeft: row.spots_left ?? 0,
    heroImage: row.hero_image || DEFAULT_HERO_IMAGE,
  };
}

/** Texto del formulario → arreglo de párrafos (columna text[]). */
function toParagraphs(text) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** "Cata de Café!" → "cata-de-cafe-x7k2q9" (único y legible). */
function makeSlug(title) {
  const base = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = crypto.randomUUID().slice(0, 6);
  return `${base || 'evento'}-${suffix}`;
}

/** Columnas editables comunes a crear y actualizar. */
function toRow(values) {
  return {
    title: values.title.trim(),
    category: values.category,
    description: toParagraphs(values.description),
    location: values.location.trim(),
    date: new Date(values.date).toISOString(),
    unit_price: Number(values.unitPrice),
    spots_total: Number(values.spotsTotal),
  };
}

/** Quita caracteres que rompen la sintaxis del filtro `or` de PostgREST. */
function sanitizeSearch(text) {
  return text.replace(/[,()%*\\]/g, ' ').trim();
}

function ensureClient() {
  if (!supabase) {
    throw new Error('Supabase no está configurado (revisa .env.local).');
  }
}

/**
 * READ — consulta remota: los criterios se envían a la API.
 * RLS devuelve los eventos publicados + los propios del organizador.
 * `signal` permite cancelar la lectura si cambian los criterios.
 */
export async function listEvents({ search = '', category = 'all', organizerId = null, signal } = {}) {
  ensureClient();
  let query = supabase
    .from(TABLE)
    .select(COLUMNS)
    .order('date', { ascending: true });

  if (category !== 'all') {
    query = query.eq('category', category);
  }

  // "Mis eventos": solo los del organizador (incluye borradores por RLS).
  if (organizerId) {
    query = query.eq('organizer_id', organizerId);
  }

  const q = sanitizeSearch(search);
  if (q) {
    // description es text[]: ilike no aplica, buscamos en título y lugar.
    query = query.or(`title.ilike.%${q}%,location.ilike.%${q}%`);
  }

  if (signal) query = query.abortSignal(signal);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(toEvent);
}

const DETAIL_COLUMNS = `${COLUMNS}, address, duration_minutes, map_label, tags, max_per_order`;

/**
 * READ (detalle) — una fila por su id. `null` significa que no existe o que
 * RLS no la deja ver a esta cuenta: ambos casos reciben el mismo mensaje.
 */
export async function getEvent(id, signal) {
  ensureClient();
  let query = supabase.from(TABLE).select(DETAIL_COLUMNS).eq('id', id);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...toEvent(data),
    address: data.address,
    durationMinutes: data.duration_minutes,
    mapLabel: data.map_label,
    tags: data.tags ?? [],
    maxPerOrder: data.max_per_order ?? 10,
  };
}

/** READ — reservas de la cuenta en sesión (RLS: reservations_select_own_or_organizer). */
export async function listMyReservations(userId, signal) {
  ensureClient();
  let query = supabase
    .from('reservations')
    .select(
      'id, code, event_id, tickets, total, currency, status, event_title_snapshot, event_date_snapshot, event_location_snapshot, created_at'
    )
    .eq('user_id', userId)
    .order('event_date_snapshot', { ascending: true });
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

/**
 * READ (detalle privado) — una reserva por su id. RLS solo la entrega a su
 * dueño o al organizador del evento; para cualquier otra cuenta llega `null`.
 */
export async function getReservation(id, signal) {
  ensureClient();
  let query = supabase
    .from('reservations')
    .select(
      'id, code, user_id, event_id, tickets, unit_price, total, currency, status, attendee_name, attendee_email, attendee_phone, attendee_notes, event_title_snapshot, event_date_snapshot, event_location_snapshot, event_image_snapshot, created_at, cancelled_at'
    )
    .eq('id', id);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * RESERVAR — función de la base (supabase/reservas.sql). En una transacción
 * bloquea el evento, valida cupos y límite por reserva y crea la reserva.
 * El trigger existente de `reservations` descuenta spots_left (y lo devuelve
 * al cancelar). Así dos personas no pueden tomar el último cupo.
 */
export async function reservarEvento({ eventId, tickets, name, email, phone, notes }) {
  ensureClient();
  const { data, error } = await supabase.rpc('reservar_evento', {
    p_event_id: eventId,
    p_tickets: Number(tickets),
    p_attendee_name: name.trim(),
    p_attendee_email: email.trim(),
    p_attendee_phone: phone?.trim() || null,
    p_attendee_notes: notes?.trim() || null,
  });
  if (error) throw error;
  return data; // fila de reservations (incluye el código generado)
}

/** CANCELAR — solo la reserva propia; la base devuelve los cupos al evento. */
export async function cancelarReserva(reservationId) {
  ensureClient();
  const { data, error } = await supabase.rpc('cancelar_reserva', {
    p_reservation_id: reservationId,
  });
  if (error) throw error;
  return data;
}

/** CREATE — organizer_id debe ser la cuenta en sesión (lo exige la política RLS). */
export async function createEvent(values, organizerId) {
  ensureClient();
  const row = toRow(values);
  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      ...row,
      organizer_id: organizerId,
      slug: makeSlug(row.title),
      spots_left: row.spots_total,
    })
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return toEvent(data);
}

/**
 * UPDATE — se identifica la fila por su `id` estable.
 * Si cambian los cupos totales, los disponibles se ajustan en la misma
 * diferencia para no perder las reservas ya hechas.
 */
export async function updateEvent(previous, values) {
  ensureClient();
  const row = toRow(values);
  const reserved = previous.spotsTotal - previous.spotsLeft;
  const { data, error } = await supabase
    .from(TABLE)
    .update({
      ...row,
      spots_left: Math.max(0, row.spots_total - reserved),
      updated_at: new Date().toISOString(),
    })
    .eq('id', previous.id)
    .select(COLUMNS);
  if (error) throw error;
  // Si RLS bloquea la operación, Supabase no da error: devuelve 0 filas.
  if (!data || data.length === 0) {
    throw new Error('No tienes permiso para editar este evento o ya no existe.');
  }
  return toEvent(data[0]);
}

/** DELETE — también confirmamos que realmente se borró una fila. */
export async function deleteEvent(id) {
  ensureClient();
  const { data, error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', id)
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('No tienes permiso para eliminar este evento o ya no existe.');
  }
  return id;
}

/** Perfil de la cuenta en sesión (nombre y rol). */
export async function getProfile(userId) {
  ensureClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, email, role')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Guarda el rol elegido al registrarse en el perfil propio.
 * Lo permite la política profiles_update_own (auth.uid() = id).
 */
export async function updateMyRole(userId, role) {
  ensureClient();
  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('id, role');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('La cuenta se creó, pero no encontramos su perfil para guardar el rol.');
  }
  return data[0];
}

/** Traduce errores técnicos a mensajes entendibles para la persona. */
export function friendlyError(err) {
  if (!err) return '';
  const msg = err.message || String(err);
  if (/Could not find the function|reservar_evento|cancelar_reserva/i.test(msg) && /function/i.test(msg)) {
    return 'Las reservas aún no están instaladas en la base: ejecuta supabase/reservas.sql en Supabase.';
  }
  if (/Failed to fetch|NetworkError/i.test(msg)) {
    return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  }
  if (/row-level security|permission denied/i.test(msg)) {
    return 'No tienes permiso para esta operación. Solo las cuentas organizadoras crean eventos y solo el organizador dueño puede editarlos o eliminarlos.';
  }
  if (/invalid input value for enum/i.test(msg)) {
    return 'La categoría no es válida para la base de datos.';
  }
  if (/foreign key|reservations/i.test(msg) && /delete|violates/i.test(msg)) {
    return 'No se puede eliminar: el evento tiene reservas asociadas.';
  }
  if (/check constraint|violates/i.test(msg)) {
    return 'Los datos no cumplen las reglas de la base (revisa precio, cupos y fecha).';
  }
  if (/Invalid login credentials/i.test(msg)) {
    return 'Correo o contraseña incorrectos.';
  }
  if (/Email not confirmed/i.test(msg)) {
    return 'Tu correo aún no está confirmado. Revisa tu bandeja de entrada o pide al administrador que confirme la cuenta.';
  }
  if (/User already registered/i.test(msg)) {
    return 'Ya existe una cuenta con ese correo. Inicia sesión.';
  }
  if (/rate limit/i.test(msg)) {
    return 'Demasiados intentos seguidos. Espera un momento y vuelve a intentarlo.';
  }
  return msg;
}
