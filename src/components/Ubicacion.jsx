import { useId, useState } from 'react';
import { MUNICIPIOS } from '../services/cercania';

/**
 * Elegir un punto de origen para ordenar la cartelera por cercanía.
 * - La ubicación se pide solo al pulsar el botón y después de explicar para qué.
 * - Alternativa sin permisos: elegir el municipio a mano.
 * - Las coordenadas no se envían ni se guardan.
 */
export default function Ubicacion({ origen, onOrigenChange }) {
  const selectId = useId();
  const [mensaje, setMensaje] = useState('');
  const [pendiente, setPendiente] = useState(false);

  function ubicar() {
    if (!window.isSecureContext || !navigator.geolocation) {
      setMensaje('Ubicación no disponible en este navegador. Elige tu municipio.');
      return;
    }
    setPendiente(true);
    setMensaje('Solicitando ubicación…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onOrigenChange({ lat: coords.latitude, lon: coords.longitude, etiqueta: 'tu ubicación' });
        setMensaje('');
        setPendiente(false);
      },
      ({ code }) => {
        const causa =
          code === 1 ? 'Permiso denegado.' : code === 3 ? 'Se agotó el tiempo.' : 'Ubicación no disponible.';
        setMensaje(`${causa} Elige tu municipio en la lista.`);
        setPendiente(false);
      },
      { timeout: 8000, maximumAge: 300000 }
    );
  }

  function elegirMunicipio(valor) {
    setMensaje('');
    const m = MUNICIPIOS.find((x) => x.id === valor);
    onOrigenChange(m ? { lat: m.lat, lon: m.lon, etiqueta: m.nombre, municipioId: m.id } : null);
  }

  return (
    <section
      aria-label="Ordenar por cercanía"
      className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl bg-white/70 shadow-sm"
    >
      <div className="flex items-center gap-2 text-sm text-on-surface-variant flex-1">
        <span className="material-symbols-outlined text-primary">near_me</span>
        <span>
          {origen
            ? <>Ordenado por cercanía a <strong className="text-on-surface">{origen.etiqueta}</strong>.</>
            : 'Usamos tu ubicación solo para ordenar los eventos por cercanía. No se guarda.'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={ubicar}
          disabled={pendiente}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm bg-primary text-white hover:bg-primary-container disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">my_location</span>
          {pendiente ? 'Ubicando…' : 'Usar mi ubicación'}
        </button>
        <label htmlFor={selectId} className="sr-only">
          Elegir municipio
        </label>
        <select
          id={selectId}
          value={origen?.municipioId ?? ''}
          onChange={(e) => elegirMunicipio(e.target.value)}
          className="h-9 px-3 rounded-full bg-white text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">{origen && !origen.municipioId ? 'Tu ubicación' : 'Elegir municipio…'}</option>
          {MUNICIPIOS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nombre}
            </option>
          ))}
        </select>
        {origen && (
          <button
            type="button"
            onClick={() => elegirMunicipio('')}
            className="px-3 py-2 rounded-full text-sm text-on-surface-variant hover:bg-surface-container-high"
          >
            Quitar orden
          </button>
        )}
      </div>
      <p role="status" className="text-xs text-on-surface-variant sm:basis-full empty:hidden">
        {mensaje}
      </p>
    </section>
  );
}
