export default function Cargando({ texto = 'Cargando…' }) {
  return (
    <p role="status" className="flex items-center justify-center gap-2 py-20 text-on-surface-variant">
      <span className="material-symbols-outlined animate-spin">progress_activity</span>
      {texto}
    </p>
  );
}
