import { useId, useState } from 'react';
import { friendlyError } from '../services/eventsService';

/** Formulario de inicio de sesión / registro con Supabase Auth. */
export default function AuthPanel({ mode, onModeChange, onSignIn, onSignUp, onClose }) {
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();

  const [name, setName] = useState('');
  const [role, setRole] = useState('attendee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignUp = mode === 'signup';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (isSignUp && name.trim().length < 2) {
      setError('Escribe tu nombre (mínimo 2 caracteres).');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Escribe un correo válido.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        const { needsConfirmation } = await onSignUp(email.trim(), password, name.trim(), role);
        if (needsConfirmation) {
          setInfo('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.');
          return;
        }
      } else {
        await onSignIn(email.trim(), password);
      }
      // La sesión llega por onAuthStateChange; la página de acceso redirige sola.
      onClose?.();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mb-8 p-6 sm:p-8 rounded-3xl bg-white shadow-[0_2px_16px_rgba(21,27,42,0.05)] relative overflow-hidden"
    >
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary to-secondary"></div>
      <div className="flex items-start justify-between mb-5">
        <h3 className="font-display text-xl text-on-surface">
          {isSignUp ? 'Crear cuenta' : 'Iniciar sesión'}
        </h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-full bg-surface-container-low hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        {isSignUp && (
          <div>
            <label htmlFor={nameId} className="block text-sm font-medium text-on-surface mb-1.5">
              Nombre
            </label>
            <input
              id={nameId}
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white"
            />
          </div>
        )}
        {isSignUp && (
          <fieldset>
            <legend className="block text-sm font-medium text-on-surface mb-1.5">
              ¿Qué quieres hacer en MyEvent?
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  value: 'attendee',
                  icon: 'confirmation_number',
                  title: 'Asistir a eventos',
                  text: 'Explora la cartelera, guarda y reserva.',
                },
                {
                  value: 'organizer',
                  icon: 'campaign',
                  title: 'Organizar eventos',
                  text: 'Publica y administra tus propios eventos.',
                },
              ].map((op) => (
                <label
                  key={op.value}
                  className={`flex gap-3 p-3 rounded-2xl cursor-pointer transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary ${
                    role === op.value
                      ? 'bg-surface-container ring-2 ring-primary'
                      : 'bg-surface-container-low hover:bg-surface-container-high'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={op.value}
                    checked={role === op.value}
                    onChange={(e) => setRole(e.target.value)}
                    className="sr-only"
                  />
                  <span className="material-symbols-outlined text-primary">{op.icon}</span>
                  <span>
                    <span className="block text-sm font-medium text-on-surface">{op.title}</span>
                    <span className="block text-xs text-on-surface-variant">{op.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div>
          <label htmlFor={emailId} className="block text-sm font-medium text-on-surface mb-1.5">
            Correo
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white"
          />
        </div>
        <div>
          <label htmlFor={passwordId} className="block text-sm font-medium text-on-surface mb-1.5">
            Contraseña
          </label>
          <input
            id={passwordId}
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-600 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {error}
          </p>
        )}
        {info && <p className="text-xs text-emerald-700">{info}</p>}

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => onModeChange(isSignUp ? 'signin' : 'signup')}
            className="text-sm text-primary hover:underline"
          >
            {isSignUp ? 'Ya tengo cuenta' : 'Crear una cuenta'}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 rounded-full text-sm text-white bg-primary hover:bg-primary-container transition-all shadow-md disabled:opacity-60 disabled:cursor-wait"
          >
            {isSubmitting ? 'Enviando…' : isSignUp ? 'Registrarme' : 'Entrar'}
          </button>
        </div>
      </div>
    </form>
  );
}
