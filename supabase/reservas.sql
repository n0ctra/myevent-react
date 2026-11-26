-- ============================================================
-- MyEvent Tech · Reservas con control de cupos
-- Ejecutar en Supabase → SQL Editor.
--
-- IMPORTANTE: este proyecto YA TIENE un trigger en `reservations` que descuenta
-- spots_left al reservar y lo devuelve al cancelar (verificado 2026-11-26:
-- con las funciones que también tocaban cupos, 1 entrada bajó 30 → 28 y la
-- cancelación subió 28 → 30). Por eso estas funciones NO modifican spots_left:
-- validan con el evento bloqueado y dejan los cupos al trigger existente.
-- ============================================================

-- ------------------------------------------------------------
-- 0) ANTES DE INSTALAR: revisa si ya existe un trigger que descuente
--    cupos al insertar en reservations. Si esta consulta devuelve filas,
--    NO instales las funciones sin revisarlo (se descontaría dos veces).
-- ------------------------------------------------------------
-- select tgname, pg_get_triggerdef(oid)
-- from pg_trigger
-- where tgrelid = 'public.reservations'::regclass and not tgisinternal;
--
-- Valores válidos de los enums usados abajo ('published', 'cancelled'):
-- select t.typname, e.enumlabel
-- from pg_enum e join pg_type t on t.oid = e.enumtypid
-- where t.typname in ('event_status', 'reservation_status');


-- ------------------------------------------------------------
-- 1) Reservar: valida y crea la reserva en una sola transacción.
--    El evento queda bloqueado (FOR UPDATE) hasta el final: dos reservas
--    simultáneas no pueden pasar ambas la validación del último cupo.
--    El descuento de spots_left lo hace el trigger existente al insertar.
-- ------------------------------------------------------------
create or replace function public.reservar_evento(
  p_event_id       uuid,
  p_tickets        integer,
  p_attendee_name  text,
  p_attendee_email text,
  p_attendee_phone text default null,
  p_attendee_notes text default null
)
returns public.reservations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user  uuid := auth.uid();
  v_event public.events%rowtype;
  v_res   public.reservations;
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión para reservar.' using errcode = '42501';
  end if;

  if p_tickets is null or p_tickets < 1 then
    raise exception 'La cantidad de entradas debe ser al menos 1.' using errcode = '22023';
  end if;

  if coalesce(btrim(p_attendee_name), '') = '' or coalesce(btrim(p_attendee_email), '') = '' then
    raise exception 'El nombre y el correo del asistente son obligatorios.' using errcode = '22023';
  end if;

  -- Bloquea la fila del evento: dos reservas simultáneas no pueden tomar el mismo cupo.
  select * into v_event from public.events where id = p_event_id for update;

  if not found or v_event.status <> 'published' then
    raise exception 'El evento no está disponible para reservas.' using errcode = 'P0002';
  end if;

  if v_event.organizer_id = v_user then
    raise exception 'No puedes reservar tu propio evento.' using errcode = '22023';
  end if;

  if v_event.date < now() then
    raise exception 'El evento ya pasó.' using errcode = '22023';
  end if;

  if p_tickets > v_event.max_per_order then
    raise exception 'Máximo % entradas por reserva.', v_event.max_per_order using errcode = '22023';
  end if;

  if p_tickets > v_event.spots_left then
    raise exception 'Solo quedan % cupos disponibles.', v_event.spots_left using errcode = '22023';
  end if;

  -- (sin UPDATE de spots_left: lo descuenta el trigger de reservations)
  insert into public.reservations (
    user_id, event_id, tickets, unit_price, total, currency,
    attendee_name, attendee_email, attendee_phone, attendee_notes,
    event_title_snapshot, event_date_snapshot, event_location_snapshot,
    event_image_snapshot, event_category_snapshot
  ) values (
    v_user, v_event.id, p_tickets, v_event.unit_price, v_event.unit_price * p_tickets, v_event.currency,
    btrim(p_attendee_name), btrim(p_attendee_email),
    nullif(btrim(coalesce(p_attendee_phone, '')), ''), nullif(btrim(coalesce(p_attendee_notes, '')), ''),
    v_event.title, v_event.date, v_event.location,
    v_event.hero_image, v_event.category
  )
  returning * into v_res;

  return v_res;
end;
$$;

revoke all on function public.reservar_evento(uuid, integer, text, text, text, text) from public, anon;
grant execute on function public.reservar_evento(uuid, integer, text, text, text, text) to authenticated;


-- ------------------------------------------------------------
-- 2) Cancelar: solo la reserva propia. Los cupos los devuelve el trigger existente.
-- ------------------------------------------------------------
create or replace function public.cancelar_reserva(p_reservation_id uuid)
returns public.reservations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión.' using errcode = '42501';
  end if;

  select * into v_res
    from public.reservations
   where id = p_reservation_id and user_id = auth.uid()
   for update;

  if not found then
    raise exception 'Reserva no encontrada.' using errcode = 'P0002';
  end if;

  if v_res.status = 'cancelled' then
    raise exception 'La reserva ya estaba cancelada.' using errcode = '22023';
  end if;

  update public.reservations
     set status = 'cancelled', cancelled_at = now()
   where id = p_reservation_id
  returning * into v_res;

  -- (sin UPDATE de spots_left: lo devuelve el trigger de reservations)
  return v_res;
end;
$$;

revoke all on function public.cancelar_reserva(uuid) from public, anon;
grant execute on function public.cancelar_reserva(uuid) to authenticated;
