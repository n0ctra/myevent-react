import { useState } from 'react';
import useToggle from '../hooks/useToggle';
import { Link } from 'react-router';
import { formatCOP, formatDateShort } from '../data/events';
import { friendlyError } from '../services/eventsService';
import ConfirmDialog from './ConfirmDialog';

/**
 * Tarjeta de un evento.
 * - El enlace al detalle usa el id real (no la posición en el arreglo).
 * - `guardado` / `onToggleGuardado`: favoritos locales de la cuenta (ocultos sin sesión).
 * - `canManage`: Editar / Eliminar para el organizador dueño (la base lo vuelve a validar).
 */
export default function EventCard({
  event,
  compact = false,
  canManage = false,
  guardado,
  onToggleGuardado,
  onDelete,
}) {
  const confirmacion = useToggle(false); // Hook personalizado de la clase de Hooks
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  const rutaDetalle = `/eventos/${encodeURIComponent(event.id)}`;

  async function confirmarEliminar() {
    setEliminando(true);
    setErrorEliminar('');
    try {
      await onDelete(event);
      // Si se eliminó, el padre retira la tarjeta y este componente se desmonta.
    } catch (err) {
      setErrorEliminar(friendlyError(err));
      setEliminando(false);
    }
  }

  return (
    <article className="group flex flex-col justify-between rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(21,27,42,0.05)] hover:shadow-[0_16px_32px_-8px_rgba(0,74,198,0.12)] transition-all duration-300 hover:-translate-y-1 relative overflow-hidden">
      <div className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r ${event.accent}`}></div>

      {guardado && (
        <div className="absolute top-4 right-4 z-10 bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-md">
          <span className="material-symbols-outlined text-sm">check_circle</span>
          Guardado
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs uppercase tracking-wide ${event.categoryClass}`}>
              {event.categoryLabel}
            </span>
            {event.status && event.status !== 'published' && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-amber-100 text-amber-900">
                {event.status}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            {event.spotsLeft} cupos
          </span>
        </div>

        {!compact && (
          <div className="relative h-44 rounded-2xl overflow-hidden mb-5 bg-surface-container">
            <img
              src={event.heroImage}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-white text-xs">
              <span className="material-symbols-outlined text-sm">schedule</span>
              {formatDateShort(event.date)}
            </div>
          </div>
        )}

        <h3 className="font-display text-lg text-on-surface line-clamp-2 mb-1">
          <Link
            to={rutaDetalle}
            className="hover:text-primary focus-visible:outline-2 focus-visible:outline-primary rounded"
          >
            {event.title}
          </Link>
        </h3>
        {compact && (
          <p className="text-sm text-on-surface-variant flex items-center gap-1.5 mb-1">
            <span className="material-symbols-outlined text-base text-primary">schedule</span>
            {formatDateShort(event.date)}
          </p>
        )}
        <p className="text-sm text-on-surface-variant flex items-center gap-1.5 mb-3">
          <span className="material-symbols-outlined text-base text-primary">location_on</span>
          {event.location}
          {typeof event.distanciaKm === 'number' && (
            <span className="ml-1 text-xs text-primary">· a {event.distanciaKm.toFixed(0)} km</span>
          )}
        </p>
        {!compact && (
          <p className="text-sm text-on-surface-variant line-clamp-2 mb-4">
            {event.description || 'Sin descripción.'}
          </p>
        )}

        {canManage && (
          <div className="flex items-center gap-2 mb-4">
            <Link
              to={`/mis-eventos/${encodeURIComponent(event.id)}/editar`}
              className="px-3 py-1.5 rounded-full text-xs bg-surface-container-low hover:bg-surface-container-high text-on-surface flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">edit</span>
              Editar
            </Link>
            <button
              type="button"
              onClick={() => {
                setErrorEliminar('');
                confirmacion.setTrue();
              }}
              className="px-3 py-1.5 rounded-full text-xs bg-red-50 hover:bg-red-100 text-red-700 flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">delete</span>
              Eliminar
            </button>
          </div>
        )}
      </div>

      <div className="pt-4 bg-surface-container-low rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <span className="block text-xs text-on-surface-variant uppercase tracking-wider">Entrada</span>
          <span className="font-display text-lg text-on-surface font-bold">{formatCOP(event.unitPrice)}</span>
        </div>
        <div className="flex items-center gap-2">
          {onToggleGuardado && (
            <button
              type="button"
              onClick={() => onToggleGuardado(event.id)}
              aria-pressed={Boolean(guardado)}
              className={`px-3 py-2 rounded-full text-sm transition-colors flex items-center gap-1 ${
                guardado
                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'bg-white text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {guardado ? 'bookmark_added' : 'bookmark'}
              </span>
              {guardado ? 'Guardado' : 'Guardar'}
            </button>
          )}
          <Link
            to={rutaDetalle}
            aria-label={`Ver detalle de ${event.title}`}
            className="px-4 py-2 rounded-full text-sm bg-primary hover:bg-primary-container text-white shadow-sm transition-all"
          >
            Ver detalle
          </Link>
        </div>
      </div>

      {canManage && (
        <ConfirmDialog
          open={confirmacion.value}
          title="¿Eliminar este evento?"
          description={`"${event.title}" se eliminará de Supabase. Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          pending={eliminando}
          error={errorEliminar}
          onConfirm={confirmarEliminar}
          onCancel={confirmacion.setFalse}
        />
      )}
    </article>
  );
}
