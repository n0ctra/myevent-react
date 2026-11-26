import { useId, useState } from 'react';
import { categories } from '../data/events';
import { friendlyError } from '../services/eventsService';

const EMPTY_FORM = {
  title: '',
  category: '',
  date: '',
  location: '',
  unitPrice: '0',
  spotsTotal: '30',
  description: '',
};

/** ISO → valor aceptado por <input type="datetime-local"> en hora local. */
function toLocalInput(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromEvent(event) {
  if (!event) return EMPTY_FORM;
  return {
    title: event.title,
    category: event.category,
    date: toLocalInput(event.date),
    location: event.location ?? '',
    unitPrice: String(event.unitPrice ?? 0),
    spotsTotal: String(event.spotsTotal ?? 0),
    description: event.description ?? '',
  };
}

/**
 * Reglas de validación en un objeto aparte: cada campo devuelve '' si es válido
 * o el mensaje de error. Respetan las columnas NOT NULL de la tabla `events`.
 * `ctx.reserved` = cupos ya reservados (solo al editar).
 */
const validationRules = {
  title: (v) => {
    const t = v.trim();
    if (!t) return 'El título es obligatorio.';
    if (t.length < 3) return 'El título debe tener al menos 3 caracteres.';
    return '';
  },
  category: (v) => (v ? '' : 'Selecciona una categoría.'),
  date: (v) => (v && !isNaN(new Date(v).getTime()) ? '' : 'Indica la fecha y hora del evento.'),
  location: (v) => (v.trim() ? '' : 'Indica el lugar del evento.'),
  unitPrice: (v) =>
    v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0
      ? ''
      : 'El precio debe ser un número entero mayor o igual a 0.',
  spotsTotal: (v, ctx) => {
    const n = Number(v);
    if (v === '' || !Number.isInteger(n) || n < 1) {
      return 'Los cupos deben ser un número entero mayor o igual a 1.';
    }
    if (n < ctx.reserved) {
      return `Ya hay ${ctx.reserved} cupos reservados; el total no puede ser menor.`;
    }
    return '';
  },
};

function validate(values, ctx) {
  const errors = {};
  for (const [field, rule] of Object.entries(validationRules)) {
    const msg = rule(values[field], ctx);
    if (msg) errors[field] = msg;
  }
  return errors;
}

/**
 * Formulario controlado para crear o editar un evento en Supabase.
 * - `initialEvent` presente → modo edición.
 * - `onSubmit(values)` es asíncrono; mientras espera se bloquea el botón.
 */
export default function EventForm({ initialEvent = null, onSubmit, onCancel }) {
  const isEdit = Boolean(initialEvent);
  const ids = {
    title: useId(),
    category: useId(),
    date: useId(),
    location: useId(),
    unitPrice: useId(),
    spotsTotal: useId(),
    description: useId(),
  };

  const [form, setForm] = useState(() => fromEvent(initialEvent));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return; // evita envíos repetidos

    const reserved = initialEvent ? initialEvent.spotsTotal - initialEvent.spotsLeft : 0;
    const nextErrors = validate(form, { reserved });
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      await onSubmit(form);
      if (!isEdit) setForm(EMPTY_FORM);
    } catch (err) {
      setSubmitError(friendlyError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass = (field) =>
    `w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:bg-white transition-all ${
      errors[field] ? 'ring-2 ring-red-400' : 'focus:ring-primary'
    }`;

  const fieldError = (field) =>
    errors[field] ? (
      <p
        id={`${ids[field]}-error`}
        role="alert"
        className="mt-1 text-xs text-red-600 flex items-center gap-1"
      >
        <span className="material-symbols-outlined text-[14px]">error</span>
        {errors[field]}
      </p>
    ) : null;

  const a11y = (field) => ({
    id: ids[field],
    'aria-invalid': !!errors[field],
    'aria-describedby': errors[field] ? `${ids[field]}-error` : undefined,
  });

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mb-8 p-6 sm:p-8 rounded-3xl bg-white shadow-[0_2px_16px_rgba(21,27,42,0.05)] relative overflow-hidden"
    >
      <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary to-secondary"></div>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="font-display text-xl text-on-surface">
            {isEdit ? 'Editar evento' : 'Nuevo evento'}
          </h3>
          <p className="text-sm text-on-surface-variant mt-1">
            Los cambios se guardan en Supabase y se conservan al recargar.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cerrar formulario"
          className="w-9 h-9 rounded-full bg-surface-container-low hover:bg-surface-container-high flex items-center justify-center text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="sm:col-span-2">
          <label htmlFor={ids.title} className="block text-sm font-medium text-on-surface mb-1.5">
            Título del evento <span className="text-red-600">*</span>
          </label>
          <input
            {...a11y('title')}
            type="text"
            value={form.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="Ej. Cata de café en Salento"
            className={inputClass('title')}
          />
          {fieldError('title')}
        </div>

        <div>
          <label htmlFor={ids.category} className="block text-sm font-medium text-on-surface mb-1.5">
            Categoría <span className="text-red-600">*</span>
          </label>
          <select
            {...a11y('category')}
            value={form.category}
            onChange={(e) => handleChange('category', e.target.value)}
            className={`${inputClass('category')} cursor-pointer`}
          >
            <option value="">— Selecciona una categoría —</option>
            {categories
              .filter((c) => c.value !== 'all')
              .map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
          </select>
          {fieldError('category')}
        </div>

        <div>
          <label htmlFor={ids.date} className="block text-sm font-medium text-on-surface mb-1.5">
            Fecha y hora <span className="text-red-600">*</span>
          </label>
          <input
            {...a11y('date')}
            type="datetime-local"
            value={form.date}
            onChange={(e) => handleChange('date', e.target.value)}
            className={inputClass('date')}
          />
          {fieldError('date')}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={ids.location} className="block text-sm font-medium text-on-surface mb-1.5">
            Lugar <span className="text-red-600">*</span>
          </label>
          <input
            {...a11y('location')}
            type="text"
            value={form.location}
            onChange={(e) => handleChange('location', e.target.value)}
            placeholder="Ej. Hacienda El Ocaso, Salento"
            className={inputClass('location')}
          />
          {fieldError('location')}
        </div>

        <div>
          <label htmlFor={ids.unitPrice} className="block text-sm font-medium text-on-surface mb-1.5">
            Precio (COP) <span className="text-red-600">*</span>
          </label>
          <input
            {...a11y('unitPrice')}
            type="number"
            min="0"
            step="1000"
            value={form.unitPrice}
            onChange={(e) => handleChange('unitPrice', e.target.value)}
            className={inputClass('unitPrice')}
          />
          {fieldError('unitPrice')}
        </div>

        <div>
          <label htmlFor={ids.spotsTotal} className="block text-sm font-medium text-on-surface mb-1.5">
            Cupos totales <span className="text-red-600">*</span>
          </label>
          <input
            {...a11y('spotsTotal')}
            type="number"
            min="1"
            value={form.spotsTotal}
            onChange={(e) => handleChange('spotsTotal', e.target.value)}
            className={inputClass('spotsTotal')}
          />
          {fieldError('spotsTotal')}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={ids.description} className="block text-sm font-medium text-on-surface mb-1.5">
            Descripción <span className="text-on-surface-variant font-normal">(opcional · separa párrafos con una línea en blanco)</span>
          </label>
          <textarea
            id={ids.description}
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={4}
            placeholder="Describe brevemente la experiencia..."
            className="w-full p-3 rounded-xl bg-surface-container-low text-on-surface text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:bg-white transition-all resize-none"
          />
        </div>
      </div>

      {submitError && (
        <p role="alert" className="mt-4 p-3 rounded-xl bg-red-50 text-sm text-red-700 flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          {submitError}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-6">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 rounded-full text-sm text-on-surface bg-surface-container hover:bg-surface-container-high transition-all"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 rounded-full text-sm text-white bg-primary hover:bg-primary-container transition-all shadow-md active:scale-95 disabled:opacity-60 disabled:cursor-wait"
        >
          {isSubmitting ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear evento'}
        </button>
      </div>
    </form>
  );
}
