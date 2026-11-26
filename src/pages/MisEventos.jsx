import { Link, useLocation } from 'react-router';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import useEvents from '../hooks/useEvents';
import { deleteEvent } from '../services/eventsService';
import EventGrid from '../components/EventGrid';
import Cargando from '../components/Cargando';
import SoloOrganizadores from '../components/SoloOrganizadores';

/**
 * Ruta privada /mis-eventos: panel CRUD del organizador.
 * App la monta con key={userId}: si cambia la cuenta, el estado empieza de cero.
 */
export default function MisEventos() {
  const { user, perfil, esOrganizador } = useAuth();
  const { state } = useLocation();
  const [aviso, setAviso] = useState(state?.aviso ?? '');

  // El filtro por organizador lo hace la API; RLS además incluye borradores propios.
  const { events, setEvents, status, error, refetch } = useEvents({
    organizerId: esOrganizador ? user.id : null,
  });

  if (perfil === undefined) return <Cargando texto="Comprobando tu perfil…" />;
  if (!esOrganizador) return <SoloOrganizadores />;

  // DELETE — la tarjeta se retira solo después de la confirmación del servidor.
  async function eliminar(evento) {
    const id = await deleteEvent(evento.id); // si falla, el diálogo muestra el error
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setAviso(`"${evento.title}" fue eliminado.`);
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-primary text-xs uppercase tracking-wider mb-2">Panel del organizador</p>
          <h1 className="font-display text-3xl text-on-surface">Mis eventos</h1>
          <p className="text-on-surface-variant mt-1">
            {status === 'success'
              ? `${events.length} evento${events.length !== 1 ? 's' : ''} a tu nombre.`
              : 'Consultando tus eventos…'}
          </p>
        </div>
        <Link
          to="/mis-eventos/nuevo"
          className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary hover:bg-primary-container text-white text-sm shadow-md"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Nuevo evento
        </Link>
      </div>

      {aviso && (
        <p role="status" className="p-3 rounded-2xl bg-emerald-50 text-sm text-emerald-800 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {aviso}
        </p>
      )}

      <EventGrid
        events={events}
        status={status}
        error={error}
        onRetry={refetch}
        currentUserId={user.id}
        onDelete={eliminar}
        emptyTitle="Todavía no tienes eventos"
        emptyText="Crea el primero con el botón Nuevo evento."
      />
    </section>
  );
}
