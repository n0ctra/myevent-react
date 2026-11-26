import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../context/useAuth';
import { listMyReservations, cancelarReserva, friendlyError } from '../services/eventsService';
import { formatCOP, formatDateShort } from '../data/events';
import Cargando from '../components/Cargando';
import ConfirmDialog from '../components/ConfirmDialog';

/** Ruta privada /mis-reservas: lectura de las reservas de la cuenta (RLS). */
export default function MisReservas() {
  const { user } = useAuth();
  const usuario = user.id;
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState(null);
  const { state } = useLocation();
  const [aviso, setAviso] = useState(state?.aviso ?? '');
  const [porCancelar, setPorCancelar] = useState(null); // reserva elegida
  const [cancelando, setCancelando] = useState(false);
  const [errorCancelar, setErrorCancelar] = useState('');
  const [ahora] = useState(() => Date.now()); // una vez al montar

  async function confirmarCancelacion() {
    setCancelando(true);
    setErrorCancelar('');
    try {
      await cancelarReserva(porCancelar.id);
      setAviso(`Reserva ${porCancelar.code} cancelada. Los cupos volvieron al evento.`);
      setPorCancelar(null);
      setRevision((n) => n + 1); // volver a consultar lo que quedó en la base
    } catch (err) {
      setErrorCancelar(friendlyError(err));
    } finally {
      setCancelando(false);
    }
  }

  useEffect(() => {
    const control = new AbortController();
    let vigente = true;
    listMyReservations(usuario, control.signal)
      .then((filas) => {
        if (vigente) setResultado({ usuario, revision, filas });
      })
      .catch((error) => {
        if (vigente && !control.signal.aborted) setResultado({ usuario, revision, error });
      });
    return () => {
      vigente = false;
      control.abort();
    };
  }, [usuario, revision]);

  const actual = resultado?.usuario === usuario && resultado?.revision === revision;

  let contenido;
  if (!actual) {
    contenido = <Cargando texto="Consultando tus reservas…" />;
  } else if (resultado.error) {
    contenido = (
      <div role="alert" className="p-6 rounded-3xl bg-red-50 text-red-800">
        <p className="mb-3">{friendlyError(resultado.error)}</p>
        <button
          type="button"
          onClick={() => setRevision((n) => n + 1)}
          className="px-4 py-2 rounded-full bg-primary text-white text-sm"
        >
          Reintentar
        </button>
      </div>
    );
  } else if (resultado.filas.length === 0) {
    contenido = (
      <div className="text-center py-16 text-on-surface-variant">
        <span className="material-symbols-outlined text-5xl mb-3 block">confirmation_number</span>
        <p className="font-display text-lg mb-1">Aún no tienes reservas</p>
        <Link to="/" className="text-sm text-primary hover:underline">
          Explorar la cartelera
        </Link>
      </div>
    );
  } else {
    contenido = (
      <ul className="flex flex-col gap-3">
        {resultado.filas.map((r) => (
          <li
            key={r.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-white shadow-[0_2px_16px_rgba(21,27,42,0.05)]"
          >
            <div>
              <Link
                to={`/eventos/${encodeURIComponent(r.event_id)}`}
                className="font-display text-lg text-on-surface hover:text-primary"
              >
                {r.event_title_snapshot}
              </Link>
              <p className="text-sm text-on-surface-variant">
                {formatDateShort(r.event_date_snapshot)}
                {r.event_location_snapshot ? ` · ${r.event_location_snapshot}` : ''}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Código{' '}
                <Link
                  to={`/mis-reservas/${encodeURIComponent(r.id)}`}
                  aria-label={`Ver detalle de la reserva ${r.code}`}
                  className="font-mono text-primary hover:underline"
                >
                  {r.code}
                </Link> · {r.tickets} entrada
                {r.tickets !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`px-3 py-1 rounded-full text-xs ${
                  r.status === 'confirmed' ? 'bg-emerald-50 text-emerald-800' : 'bg-surface-container text-on-surface'
                }`}
              >
                {r.status}
              </span>
              <span className="font-display font-bold">{formatCOP(r.total)}</span>
              {r.status !== 'cancelled' && new Date(r.event_date_snapshot).getTime() > ahora && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorCancelar('');
                    setPorCancelar(r);
                  }}
                  className="px-3 py-1.5 rounded-full text-xs bg-red-50 hover:bg-red-100 text-red-700"
                >
                  Cancelar
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div>
        <p className="text-primary text-xs uppercase tracking-wider mb-2">Tu cuenta</p>
        <h1 className="font-display text-3xl text-on-surface">Mis reservas</h1>
      </div>
      {aviso && (
        <p role="status" className="p-3 rounded-2xl bg-emerald-50 text-sm text-emerald-800 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {aviso}
        </p>
      )}
      {contenido}
      <ConfirmDialog
        open={Boolean(porCancelar)}
        title="¿Cancelar esta reserva?"
        description={
          porCancelar
            ? `${porCancelar.event_title_snapshot} · código ${porCancelar.code}. Los cupos vuelven al evento.`
            : ''
        }
        confirmLabel="Cancelar reserva"
        pendingLabel="Cancelando…"
        pending={cancelando}
        error={errorCancelar}
        onConfirm={confirmarCancelacion}
        onCancel={() => setPorCancelar(null)}
      />
    </section>
  );
}
