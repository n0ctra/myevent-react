import { Link } from 'react-router';

export default function Hero() {
    return (
      <section className="flex flex-col items-center text-center max-w-4xl mx-auto mb-14 sm:mb-20">
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-surface-container-high text-primary mb-6 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
          <span className="w-2 h-2 rounded-full bg-primary -ml-4"></span>
          <span className="text-xs uppercase tracking-wider text-on-surface-variant">
            Sala, mesa o escenario
          </span>
        </div>
        <h1 className="font-display text-4xl sm:text-6xl text-on-surface mb-6 tracking-tight leading-[1.08]">
          Crea el evento.{' '}
          <span className="bg-gradient-to-r from-primary via-primary-container to-secondary text-transparent bg-clip-text">
            Reserva tu lugar.
          </span>
        </h1>
        <p className="text-lg text-on-surface-variant max-w-2xl mb-9 leading-relaxed">
          Publica catas de café especial, talleres y encuentros en el Quindío. La
          gente reserva en segundos y tú ves cuántas plazas quedan.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href="#cartelera"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-primary hover:bg-primary-container text-white font-medium shadow-lg transition-all"
          >
            <span className="material-symbols-outlined text-lg">calendar_month</span>
            Ver cartelera
          </a>
          <Link
            to="/mis-eventos/nuevo"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-surface-container-high hover:bg-surface-container text-on-surface font-medium transition-all"
          >
            <span className="material-symbols-outlined text-lg text-primary">
              add_circle
            </span>
            Nuevo evento
          </Link>
        </div>
      </section>
    );
  }