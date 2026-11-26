export default function Footer() {
    return (
      <footer className="relative z-10 w-full bg-surface-container-low mt-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <span className="font-display text-sm font-bold text-on-surface-variant">
              MyEvent Tech
            </span>
            <span className="hidden sm:inline text-outline-variant">•</span>
            <p className="text-sm text-on-surface-variant">
              © 2025 MyEvent Tech Colombia S.A.S. Todos los derechos reservados.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="font-medium">Sistemas operativos</span>
            </div>
            <a href="#" className="hover:text-on-surface transition-colors">
              Privacidad y términos
            </a>
            <a href="#" className="hover:text-on-surface transition-colors">
              Soporte
            </a>
            <a href="#" className="hover:text-on-surface transition-colors">
              Salas y espacios
            </a>
          </div>
        </div>
      </footer>
    );
  }