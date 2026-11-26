import { useId } from 'react';
import { categories } from '../data/events';

export default function FilterBar({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  resultCount,
}) {
  const searchId = useId();
  const categoryId = useId();

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 bg-surface-container-low/60 rounded-3xl p-6 sm:p-8">
      <div>
        <div className="flex items-center gap-2 text-primary text-xs uppercase tracking-wider mb-2">
          <span className="material-symbols-outlined text-base">
            confirmation_number
          </span>
          <span>Cartelera</span>
        </div>
        <h2 className="font-display text-3xl text-on-surface">Próximos eventos</h2>
        <p className="text-base text-on-surface-variant mt-1">
          {resultCount === null
            ? 'Consultando eventos…'
            : `${resultCount} evento${resultCount !== 1 ? 's' : ''} disponible${resultCount !== 1 ? 's' : ''}.`}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
        <div className="relative flex-1 sm:w-72">
          <label htmlFor={searchId} className="sr-only">
            Buscar eventos
          </label>
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">
            search
          </span>
          <input
            id={searchId}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por ciudad o experiencia..."
            className="w-full h-11 pl-10 pr-4 bg-white text-on-surface placeholder:text-outline text-sm rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all"
          />
        </div>

        <div className="relative sm:w-56">
          <label htmlFor={categoryId} className="sr-only">
            Filtrar por categoría
          </label>
          <select
            id={categoryId}
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full h-11 pl-4 pr-10 appearance-none bg-white text-on-surface text-sm rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer transition-all"
          >
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">
            expand_more
          </span>
        </div>
      </div>
    </div>
  );
}