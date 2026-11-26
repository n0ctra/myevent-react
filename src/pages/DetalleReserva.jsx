import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../context/useAuth';
import useReserva from '../hooks/useReserva';
import { cancelarReserva, friendlyError } from '../services/eventsService';
import { formatCOP } from '../data/events';
import Cargando from '../components/Cargando';
import ConfirmDialog from '../components/ConfirmDialog';

const fechaHora = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'full',
  timeStyle: 'short',
});

function formatear(iso) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '—' : fechaHora.format(d);
}

/**
 * Ruta privada /mis-reservas/:id — detalle de una reserva.
 * RLS solo la entrega a su dueño o al organizador del evento. Para otra
 * cuenta llega vacía: "no disponible", igual que si no existiera.
 */
export default function DetalleReserva() {
  const { id } = useParams();
  const { user } = useAuth();
  const { estado, reserva, error, recargar } = useReserva(id);

  const [confirmando, setConfirmando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [errorCancelar, setErrorCancelar] = useState('');
  const [aviso, setAviso] = useState('');
  const [ahora] = useState(() => Date.now()); // una vez al montar

  const volver = (
    <Link to="/mis-reservas" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Volver a mis reservas
    </Link>
  );

  if (estado === 'cargando') return <Cargando texto="Consultando reserva…" />;

  if (estado === 'error') {
    return (
      <div role="alert" className="p-6 rounded-3xl bg-red-50 text-red-800">
        <p className="font-display text-lg mb-1">No se pudo consultar la reserva</p>
        <p className="text-sm mb-4">{friendlyError(error)}</p>
        <div className="flex items-center gap-4">
          <button type="button" onClick={recargar} className="px-5 py-2.5 rounded-full text-sm text-white bg-primary">
            Reintentar
          </button>
          {volver}
        </div>
      </div>
    );
  }

  if (estado === 'invalido' || estado === 'no-encontrado') {
    // id inválido, inexistente o de otra cuenta: el mismo mensaje.
    return (
      <div role="status" className="p-6 rounded-3xl bg-surface-container-low">
        <p className="font-display text-lg mb-2">Reserva no disponible</p>
        <p className="text-sm text-on-surface-variant mb-4">
          No existe o no pertenece a tu cuenta.
        </p>
        {volver}
      </div>
    );
  }

  const esMia = reserva.user_id === user.id;
  const cancelable =
    esMia && reserva.status !== 'cancelled' && new Date(reserva.event_date_snapshot).getTime() > ahora;

  async function cancelar() {
    setCancelando(true);
    setErrorCancelar('');
    try {
      await cancelarReserva(reserva.id);
      setConfirmando(false);
      setAviso('Reserva cancelada. Los cupos volvieron al evento.');
      recargar(); // mostrar lo que quedó guardado en la base
    } catch (err) {
      setErrorCancelar(friendlyError(err));
    } finally {
      setCancelando(false);
    }
  }

  return (
    <article className="flex flex-col gap-6 max-w-3xl">
      {volver}

      {aviso && (
        <p role="status" className="p-3 rounded-2xl bg-emerald-50 text-sm text-emerald-800 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {aviso}
        </p>
      )}

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-primary text-xs uppercase tracking-wider mb-2">
            {esMia ? 'Tu reserva' : 'Reserva de un asistente de tu evento'}
          </p>
          <h1 className="font-display text-3xl text-on-surface">{reserva.event_title_snapshot}</h1>
          <p className="text-on-surface-variant mt-1">
            Código <span className="font-mono">{reserva.code}</span>
          </p>
        </div>
        <span
          className={`self-start px-3 py-1 rounded-full text-sm ${
            reserva.status === 'cancelled' ? 'bg-surface-container text-on-surface' : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {reserva.status}
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(21,27,42,0.05)]">
          <h2 className="font-display text-lg mb-3">Evento</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Fecha</dt>
              <dd className="first-letter:uppercase">{formatear(reserva.event_date_snapshot)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Lugar</dt>
              <dd>{reserva.event_location_snapshot || '—'}</dd>
            </div>
          </dl>
          <Link
            to={`/eventos/${encodeURIComponent(reserva.event_id)}`}
            className="inline-block mt-4 text-sm text-primary hover:underline"
          >
            Ver evento
          </Link>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(21,27,42,0.05)]">
          <h2 className="font-display text-lg mb-3">Asistente y pago</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Nombre</dt>
              <dd>{reserva.attendee_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Correo</dt>
              <dd className="break-all">{reserva.attendee_email}</dd>
            </div>
            {reserva.attendee_phone && (
              <div>
                <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Teléfono</dt>
                <dd>{reserva.attendee_phone}</dd>
              </div>
            )}
            {reserva.attendee_notes && (
              <div>
                <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Notas</dt>
                <dd>{reserva.attendee_notes}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Entradas</dt>
              <dd>
                {reserva.tickets} × {formatCOP(reserva.unit_price)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Total</dt>
              <dd className="font-display text-xl font-bold">{formatCOP(reserva.total)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <p className="text-xs text-on-surface-variant">
        Reservada el {formatear(reserva.created_at)}
        {reserva.cancelled_at ? ` · cancelada el ${formatear(reserva.cancelled_at)}` : ''}
      </p>

      {cancelable && (
        <div>
          <button
            type="button"
            onClick={() => {
              setErrorCancelar('');
              setConfirmando(true);
            }}
            className="px-5 py-2.5 rounded-full text-sm bg-red-50 hover:bg-red-100 text-red-700"
          >
            Cancelar reserva
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmando}
        title="¿Cancelar esta reserva?"
        description={`${reserva.event_title_snapshot} · código ${reserva.code}. Los cupos vuelven al evento.`}
        confirmLabel="Cancelar reserva"
        pendingLabel="Cancelando…"
        pending={cancelando}
        error={errorCancelar}
        onConfirm={cancelar}
        onCancel={() => setConfirmando(false)}
      />
    </article>
  );
}
