import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import useEvento from '../hooks/useEvento';
import { useAuth } from '../context/useAuth';
import { deleteEvent, friendlyError } from '../services/eventsService';
import { formatCOP } from '../data/events';
import Cargando from '../components/Cargando';
import ConfirmDialog from '../components/ConfirmDialog';
import ReservaForm from '../components/ReservaForm';

function Aviso({ tipo = 'info', children }) {
  const estilos = {
    info: 'bg-surface-container-low text-on-surface',
    error: 'bg-red-50 text-red-800',
    ok: 'bg-emerald-50 text-emerald-800',
  };
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`p-6 rounded-3xl ${estilos[tipo]}`}>
      {children}
    </div>
  );
}

const fechaLarga = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Detalle público de un evento: /eventos/:id */
export default function DetalleEvento() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user, perfil } = useAuth();
  const { estado, evento, error, reintentar } = useEvento(id);

  const [confirmando, setConfirmando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  const volver = (
    <Link to="/" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <span className="material-symbols-outlined text-[18px]">arrow_back</span>
      Volver a la cartelera
    </Link>
  );

  if (estado === 'invalido') {
    return (
      <Aviso>
        <p className="font-display text-lg mb-2">Identificador inválido</p>
        <p className="text-sm text-on-surface-variant mb-4">La dirección no corresponde a un evento.</p>
        {volver}
      </Aviso>
    );
  }
  if (estado === 'cargando') return <Cargando texto="Consultando evento…" />;
  if (estado === 'error') {
    return (
      <Aviso tipo="error">
        <p className="font-display text-lg mb-1">No se pudo consultar el evento</p>
        <p className="text-sm mb-4">{friendlyError(error)}</p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={reintentar}
            className="px-5 py-2.5 rounded-full text-sm text-white bg-primary hover:bg-primary-container"
          >
            Reintentar
          </button>
          {volver}
        </div>
      </Aviso>
    );
  }
  if (estado === 'no-encontrado') {
    // Una fila inexistente y una que esta cuenta no puede ver reciben el mismo mensaje.
    return (
      <Aviso>
        <p className="font-display text-lg mb-2">Evento no disponible</p>
        <p className="text-sm text-on-surface-variant mb-4">
          No existe o no está publicado para tu cuenta.
        </p>
        {volver}
      </Aviso>
    );
  }

  const esDueno = Boolean(user) && evento.ownerId === user.id;
  const parrafos = evento.description ? evento.description.split('\n\n') : [];
  const fecha = new Date(evento.date);

  async function eliminar() {
    setEliminando(true);
    setErrorEliminar('');
    try {
      await deleteEvent(evento.id);
      // Navegamos solo después de que el servidor confirma la eliminación.
      navigate('/mis-eventos', { replace: true, state: { aviso: `"${evento.title}" fue eliminado.` } });
    } catch (err) {
      setErrorEliminar(friendlyError(err));
      setEliminando(false);
    }
  }

  return (
    <article className="flex flex-col gap-6">
      {volver}

      {state?.aviso && (
        <p role="status" className="p-3 rounded-2xl bg-emerald-50 text-sm text-emerald-800 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {state.aviso}
        </p>
      )}

      <div className="relative h-64 sm:h-80 rounded-3xl overflow-hidden bg-surface-container">
        <img src={evento.heroImage} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"></div>
        <div className="absolute bottom-6 left-6 right-6 text-white">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className={`inline-flex px-3 py-1 rounded-full text-xs uppercase tracking-wide ${evento.categoryClass}`}>
              {evento.categoryLabel}
            </span>
            {evento.status !== 'published' && (
              <span className="inline-flex px-3 py-1 rounded-full text-xs bg-amber-100 text-amber-900">
                {evento.status}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl">{evento.title}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-3xl bg-white p-6 sm:p-8 shadow-[0_2px_16px_rgba(21,27,42,0.05)]">
          <h2 className="font-display text-xl mb-4">Sobre el evento</h2>
          {parrafos.length > 0 ? (
            parrafos.map((p, i) => (
              <p key={i} className="text-on-surface-variant mb-3 leading-relaxed">
                {p}
              </p>
            ))
          ) : (
            <p className="text-on-surface-variant">Sin descripción.</p>
          )}
          {evento.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2 mt-4" aria-label="Etiquetas">
              {evento.tags.map((t) => (
                <li key={t} className="px-3 py-1 rounded-full text-xs bg-surface-container text-on-surface">
                  #{t}
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(21,27,42,0.05)] flex flex-col gap-4 h-fit">
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Fecha</dt>
              <dd className="text-on-surface first-letter:uppercase">
                {isNaN(fecha.getTime()) ? '—' : fechaLarga.format(fecha)}
                {evento.durationMinutes ? ` · ${evento.durationMinutes} min` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Lugar</dt>
              <dd className="text-on-surface">
                {evento.location}
                {evento.address && <span className="block text-on-surface-variant">{evento.address}</span>}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Entrada</dt>
              <dd className="font-display text-xl font-bold">{formatCOP(evento.unitPrice)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-on-surface-variant">Cupos</dt>
              <dd className="text-on-surface">
                {evento.spotsLeft} disponibles de {evento.spotsTotal}
              </dd>
            </div>
          </dl>

          {/* key: se remonta al cambiar de cuenta y cuando llega el perfil, para rellenar el nombre */}
          <ReservaForm key={`${user?.id ?? 'anonimo'}:${perfil === undefined ? 'cargando' : 'listo'}`} evento={evento} />

          {esDueno && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-surface-container">
              <Link
                to={`/mis-eventos/${encodeURIComponent(evento.id)}/editar`}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-sm bg-surface-container-low hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined text-[18px]">edit</span>
                Editar
              </Link>
              <button
                type="button"
                onClick={() => {
                  setErrorEliminar('');
                  setConfirmando(true);
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-full text-sm bg-red-50 hover:bg-red-100 text-red-700"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
                Eliminar
              </button>
            </div>
          )}
        </aside>
      </div>

      {esDueno && (
        <ConfirmDialog
          open={confirmando}
          title="¿Eliminar este evento?"
          description={`"${evento.title}" se eliminará de Supabase. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          pending={eliminando}
          error={errorEliminar}
          onConfirm={eliminar}
          onCancel={() => setConfirmando(false)}
        />
      )}
    </article>
  );
}
