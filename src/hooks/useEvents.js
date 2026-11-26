import { useCallback, useEffect, useState } from 'react';
import { listEvents } from '../services/eventsService';
import { isSupabaseConfigured } from '../lib/supabase';

const DEBOUNCE_MS = 350;
const NOT_CONFIGURED = new Error('Supabase no está configurado (revisa .env.local).');

/**
 * Hook de lectura: sincroniza la lista con la API según los criterios actuales.
 *
 * - Dependencias: `search`, `category`, `organizerId` y `reloadKey`. Si cambian, se cancela
 *   la lectura anterior y se prepara una nueva.
 * - Limpieza: limpia el temporizador del debounce y aborta la petición con
 *   AbortController, así una respuesta vieja nunca reemplaza a la actual.
 * - Cada resultado se guarda con la "clave" de la solicitud que lo produjo.
 *   Si la clave no coincide con los criterios actuales, el estado es 'loading':
 *   nunca mostramos el resultado (o el error) de una búsqueda anterior.
 */
export default function useEvents({ search = '', category = 'all', organizerId = null }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, events: [], error: null });

  const requestKey = `${search}|${category}|${organizerId}|${reloadKey}`;

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const key = `${search}|${category}|${organizerId}|${reloadKey}`;
    const controller = new AbortController();

    // Pausa breve al escribir para no enviar una petición por tecla.
    const timer = setTimeout(async () => {
      try {
        const events = await listEvents({ search, category, organizerId, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ key, events, error: null });
      } catch (err) {
        // Una cancelación esperada no se muestra como error.
        if (controller.signal.aborted || err?.name === 'AbortError') return;
        setResult({ key, events: [], error: err });
      }
    }, search ? DEBOUNCE_MS : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category, organizerId, reloadKey]);

  const refetch = useCallback(() => setReloadKey((k) => k + 1), []);

  // Permite ajustar la copia en memoria tras una escritura confirmada.
  const setEvents = useCallback(
    (updater) =>
      setResult((prev) => ({
        ...prev,
        events: typeof updater === 'function' ? updater(prev.events) : updater,
      })),
    []
  );

  let status;
  let error = null;
  if (!isSupabaseConfigured) {
    status = 'error';
    error = NOT_CONFIGURED;
  } else if (result.key !== requestKey) {
    status = 'loading';
  } else if (result.error) {
    status = 'error';
    error = result.error;
  } else {
    status = 'success';
  }

  return { events: result.events, setEvents, status, error, refetch };
}
