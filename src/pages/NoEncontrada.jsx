import { Link, useLocation } from 'react-router';

/** Dirección desconocida (distinta de "evento no disponible"). */
export default function NoEncontrada() {
  const { pathname } = useLocation();
  return (
    <section className="text-center py-20">
      <p className="font-display text-6xl text-primary mb-4">404</p>
      <h1 className="font-display text-2xl mb-2">Página no encontrada</h1>
      <p className="text-on-surface-variant mb-6 break-all">
        No hay ninguna vista en <code>{pathname}</code>.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white hover:bg-primary-container"
      >
        <span className="material-symbols-outlined text-[18px]">home</span>
        Ir a la cartelera
      </Link>
    </section>
  );
}
