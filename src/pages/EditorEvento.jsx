import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../context/useAuth';
import useEvento from '../hooks/useEvento';
import { createEvent, updateEvent, friendlyError } from '../services/eventsService';
import EventForm from '../components/EventForm';
import Cargando from '../components/Cargando';
import SoloOrganizadores from '../components/SoloOrganizadores';

/** Rutas privadas /mis-eventos/nuevo y /mis-eventos/:id/editar */
export default function EditorEvento() {
  const { id } = useParams(); // undefined en /nuevo
  const { user, perfil, esOrganizador } = useAuth();
  const navigate = useNavigate();
  const esEdicion = id !== undefined;
  const { estado, evento, error, reintentar } = useEvento(esEdicion ? id : undefined);

  if (perfil === undefined) return <Cargando texto="Comprobando tu perfil…" />;
  if (!esOrganizador) return <SoloOrganizadores />;

  const volver = (
    <Link to="/mis-eventos" className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-4">
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Volver a mis eventos
    </Link>
  );

  if (esEdicion) {
    if (estado === 'cargando') return <Cargando texto="Consultando evento…" />;
    if (estado === 'error') {
      return (
        <div role="alert" className="p-6 rounded-3xl bg-red-50 text-red-800">
          <p className="mb-3">{friendlyError(error)}</p>
          <button type="button" onClick={reintentar} className="px-4 py-2 rounded-full bg-primary text-white text-sm">
            Reintentar
          </button>
        </div>
      );
    }
    // id inválido, inexistente o de otra persona: mismo mensaje (RLS bloquearía la edición igual).
    if (estado !== 'listo' || evento.ownerId !== user.id) {
      return (
        <div className="p-6 rounded-3xl bg-surface-container-low">
          <p className="font-display text-lg mb-2">Evento no disponible para editar</p>
          {volver}
        </div>
      );
    }
  }

  // Navegar después de guardar: solo cuando el servidor confirmó la escritura.
  async function guardar(values) {
    const guardado = esEdicion ? await updateEvent(evento, values) : await createEvent(values, user.id);
    navigate(`/eventos/${encodeURIComponent(guardado.id)}`, {
      state: { aviso: esEdicion ? 'Cambios guardados.' : 'Evento creado y guardado en Supabase.' },
    });
  }

  return (
    <section>
      {volver}
      <EventForm
        key={esEdicion ? evento.id : 'nuevo'}
        initialEvent={esEdicion ? evento : null}
        onSubmit={guardar}
        onCancel={() => navigate('/mis-eventos')}
      />
    </section>
  );
}
