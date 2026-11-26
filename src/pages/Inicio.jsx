import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import Hero from '../components/Hero';
import FilterBar from '../components/FilterBar';
import EventGrid from '../components/EventGrid';
import Ubicacion from '../components/Ubicacion';
import useEvents from '../hooks/useEvents';
import useVistaCompacta from '../hooks/useVistaCompacta';
import useFavoritos from '../hooks/useFavoritos';
import { useAuth } from '../context/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { ordenarPorCercania } from '../services/cercania';

/**
 * Página pública: cartelera.
 * - Búsqueda y categoría viajan en la URL (?q=…&cat=…): se pueden compartir y
 *   sobreviven a la recarga, sin copiarlas a otro estado.
 * - Se monta con key={userId} desde App: al cambiar de cuenta no quedan favoritos ajenos.
 */
export default function Inicio() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const category = params.get('cat') ?? 'all';

  function actualizarParametro(nombre, valor, vacio) {
    setParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev);
        if (!valor || valor === vacio) siguiente.delete(nombre);
        else siguiente.set(nombre, valor);
        return siguiente;
      },
      { replace: true } // escribir no debe llenar el historial de Atrás
    );
  }

  const { events, status, error, refetch } = useEvents({ search, category });
  const { compacta, alternar } = useVistaCompacta();
  const favoritos = useFavoritos(user?.id ?? null);
  const [origen, setOrigen] = useState(null);

  // Orden local sobre los resultados ya filtrados por la API (derivado, sin otro estado).
  const visibles = useMemo(
    () => (origen ? ordenarPorCercania(events, origen) : events),
    [events, origen]
  );

  return (
    <>
      <Hero />

      <section id="cartelera" className="w-full flex flex-col gap-4 pt-4 scroll-mt-24">
        {!isSupabaseConfigured && (
          <div className="p-4 rounded-2xl bg-amber-50 text-amber-900 text-sm">
            Falta configurar Supabase: crea <code>.env.local</code> con <code>VITE_SUPABASE_URL</code> y{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> (ver README).
          </div>
        )}

        <FilterBar
          search={search}
          onSearchChange={(v) => actualizarParametro('q', v, '')}
          category={category}
          onCategoryChange={(v) => actualizarParametro('cat', v, 'all')}
          resultCount={status === 'loading' ? null : events.length}
        />

        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1">
            <Ubicacion origen={origen} onOrigenChange={setOrigen} />
          </div>
          <button
            type="button"
            onClick={alternar}
            aria-pressed={compacta}
            className="self-start lg:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-surface-container-high text-sm shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">
              {compacta ? 'view_agenda' : 'view_compact'}
            </span>
            Vista compacta
          </button>
        </div>

        <EventGrid
          events={visibles}
          status={status}
          error={error}
          onRetry={refetch}
          compact={compacta}
          favoritos={favoritos}
        />
      </section>
    </>
  );
}
