import { Link } from 'react-router';

export default function SoloOrganizadores() {
  return (
    <div role="status" className="p-8 rounded-3xl bg-surface-container-low text-center">
      <span className="material-symbols-outlined text-5xl text-primary mb-3 block">badge</span>
      <p className="font-display text-lg mb-1">Esta sección es para organizadores</p>
      <p className="text-sm text-on-surface-variant mb-5">
        Tu cuenta no tiene rol de organizador, así que no puede crear ni administrar eventos.
      </p>
      <Link to="/" className="text-sm text-primary hover:underline">
        Ir a la cartelera
      </Link>
    </div>
  );
}
