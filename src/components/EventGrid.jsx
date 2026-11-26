import EventCard from './EventCard';
import { friendlyError } from '../services/eventsService';

/**
 * Presenta los cuatro resultados posibles de la consulta:
 * carga, error (con reintento), respuesta vacía y resultados.
 */
export default function EventGrid({
  events,
  status,
  error,
  onRetry,
  compact = false,
  currentUserId,
  favoritos,
  onDelete,
  emptyTitle = 'Sin resultados',
  emptyText = 'Prueba con otra categoría o término.',
}) {
  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <span className="sr-only">Cargando eventos…</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(21,27,42,0.05)] animate-pulse">
            <div className="h-5 w-24 rounded-full bg-surface-container mb-4"></div>
            {!compact && <div className="h-44 rounded-2xl bg-surface-container mb-5"></div>}
            <div className="h-5 w-3/4 rounded bg-surface-container mb-2"></div>
            <div className="h-4 w-1/2 rounded bg-surface-container"></div>
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="text-center py-16 px-6 rounded-3xl bg-red-50 text-red-800">
        <span className="material-symbols-outlined text-5xl mb-3 block">cloud_off</span>
        <p className="font-display text-lg mb-1">No pudimos cargar los eventos</p>
        <p className="text-sm mb-5">{friendlyError(error)}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-5 py-2.5 rounded-full text-sm text-white bg-primary hover:bg-primary-container shadow-sm"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="text-center py-20 text-on-surface-variant">
        <span className="material-symbols-outlined text-5xl mb-3 block">search_off</span>
        <p className="font-display text-lg mb-1">{emptyTitle}</p>
        <p className="text-sm">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          compact={compact}
          canManage={Boolean(currentUserId) && event.ownerId === currentUserId && Boolean(onDelete)}
          guardado={favoritos?.habilitado ? favoritos.esFavorito(event.id) : undefined}
          onToggleGuardado={favoritos?.habilitado ? favoritos.alternar : undefined}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
