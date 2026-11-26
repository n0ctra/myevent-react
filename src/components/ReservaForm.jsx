import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/useAuth';
import { reservarEvento, friendlyError } from '../services/eventsService';
import { formatCOP } from '../data/events';

/**
 * Formulario de reserva del detalle.
 * La validación aquí es de experiencia de uso; la regla real (cupos, límite
 * por reserva, evento publicado y futuro) la vuelve a aplicar la función
 * reservar_evento dentro de la base.
 */
export default function ReservaForm({ evento }) {
  const { sesion, user, perfil } = useAuth();
  const navigate = useNavigate();
  const ids = { tickets: useId(), name: useId(), email: useId(), phone: useId(), notes: useId() };

  const limite = Math.max(0, Math.min(evento.maxPerOrder ?? 10, evento.spotsLeft));
  const [form, setForm] = useState(() => ({
    tickets: '1',
    name: perfil?.name ?? '',
    email: user?.email ?? '',
    phone: '',
    notes: '',
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [enviando, setEnviando] = useState(false);
  // Hora tomada una vez al montar: el render no debe depender de un reloj cambiante.
  const [ahora] = useState(() => Date.now());

  const caja = 'rounded-2xl bg-surface-container-low p-4 text-sm';

  // Casos en que no se ofrece el formulario.
  if (sesion === undefined) return null;
  if (!sesion) {
    return (
      <div className={caja}>
        <p className="mb-3 text-on-surface-variant">Inicia sesión para reservar tu lugar.</p>
        <Link to="/acceso" className="inline-flex px-5 py-2.5 rounded-full bg-primary text-white hover:bg-primary-container">
          Iniciar sesión
        </Link>
      </div>
    );
  }
  if (evento.ownerId === user.id) {
    return <p className={caja}>Eres el organizador de este evento.</p>;
  }
  if (evento.status !== 'published') {
    return <p className={caja}>Este evento no está abierto a reservas.</p>;
  }
  if (new Date(evento.date).getTime() < ahora) {
    return <p className={caja}>Este evento ya finalizó.</p>;
  }
  if (evento.spotsLeft <= 0) {
    return <p className={`${caja} font-medium text-red-700`}>Agotado: no quedan cupos.</p>;
  }

  const tickets = Number(form.tickets);
  const total = Number.isInteger(tickets) && tickets > 0 ? tickets * evento.unitPrice : 0;

  function cambiar(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    if (errors[campo]) setErrors((prev) => ({ ...prev, [campo]: '' }));
  }

  function validar() {
    const e = {};
    if (!Number.isInteger(tickets) || tickets < 1) e.tickets = 'Elige al menos 1 entrada.';
    else if (tickets > limite) e.tickets = `Máximo ${limite} entrada${limite !== 1 ? 's' : ''} en esta reserva.`;
    if (form.name.trim().length < 2) e.name = 'Escribe el nombre del asistente.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Escribe un correo válido.';
    return e;
  }

  async function reservar(ev) {
    ev.preventDefault();
    if (enviando) return;
    const e = validar();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setEnviando(true);
    setSubmitError('');
    try {
      const reserva = await reservarEvento({ eventId: evento.id, ...form });
      // Navegamos solo después de que la base confirmó la reserva.
      navigate('/mis-reservas', {
        state: { aviso: `Reserva confirmada para "${evento.title}". Código ${reserva.code}.` },
      });
    } catch (err) {
      setSubmitError(friendlyError(err));
      setEnviando(false);
    }
  }

  const input =
    'w-full h-10 px-3 rounded-xl bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white';
  const error = (campo) =>
    errors[campo] ? (
      <p id={`${ids[campo]}-e`} role="alert" className="mt-1 text-xs text-red-600">
        {errors[campo]}
      </p>
    ) : null;
  const a11y = (campo) => ({
    id: ids[campo],
    'aria-invalid': Boolean(errors[campo]),
    'aria-describedby': errors[campo] ? `${ids[campo]}-e` : undefined,
  });

  return (
    <form onSubmit={reservar} noValidate className="flex flex-col gap-3 pt-2 border-t border-surface-container">
      <h2 className="font-display text-lg">Reservar</h2>

      <div>
        <label htmlFor={ids.tickets} className="block text-xs font-medium mb-1">
          Entradas (máx. {limite})
        </label>
        <input
          {...a11y('tickets')}
          type="number"
          min="1"
          max={limite}
          value={form.tickets}
          onChange={(e) => cambiar('tickets', e.target.value)}
          className={input}
        />
        {error('tickets')}
      </div>

      <div>
        <label htmlFor={ids.name} className="block text-xs font-medium mb-1">
          Nombre del asistente
        </label>
        <input {...a11y('name')} type="text" autoComplete="name" value={form.name} onChange={(e) => cambiar('name', e.target.value)} className={input} />
        {error('name')}
      </div>

      <div>
        <label htmlFor={ids.email} className="block text-xs font-medium mb-1">
          Correo
        </label>
        <input {...a11y('email')} type="email" autoComplete="email" value={form.email} onChange={(e) => cambiar('email', e.target.value)} className={input} />
        {error('email')}
      </div>

      <div>
        <label htmlFor={ids.phone} className="block text-xs font-medium mb-1">
          Teléfono <span className="font-normal text-on-surface-variant">(opcional)</span>
        </label>
        <input id={ids.phone} type="tel" autoComplete="tel" value={form.phone} onChange={(e) => cambiar('phone', e.target.value)} className={input} />
      </div>

      <div>
        <label htmlFor={ids.notes} className="block text-xs font-medium mb-1">
          Notas <span className="font-normal text-on-surface-variant">(opcional)</span>
        </label>
        <textarea
          id={ids.notes}
          rows={2}
          value={form.notes}
          onChange={(e) => cambiar('notes', e.target.value)}
          className="w-full p-3 rounded-xl bg-surface-container-low text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white resize-none"
        />
      </div>

      <p className="flex items-center justify-between text-sm">
        <span className="text-on-surface-variant">Total</span>
        <span className="font-display text-lg font-bold">{formatCOP(total)}</span>
      </p>

      {submitError && (
        <p role="alert" className="p-3 rounded-xl bg-red-50 text-sm text-red-700">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="w-full px-5 py-3 rounded-full text-sm text-white bg-primary hover:bg-primary-container shadow-md disabled:opacity-60 disabled:cursor-wait"
      >
        {enviando ? 'Reservando…' : 'Confirmar reserva'}
      </button>
    </form>
  );
}
