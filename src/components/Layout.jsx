import Header from './Header';
import Footer from './Footer';

/** Marco compartido: permanece montado mientras cambian las rutas (children). */
export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <div className="fixed inset-0 pointer-events-none overflow-hidden ambient">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1000px] h-[480px] bg-gradient-to-b from-[#e0ecff]/60 via-[#dbeafe]/40 to-transparent blur-3xl opacity-70"></div>
        <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-purple-200/30 rounded-full blur-[120px]"></div>
      </div>

      <Header />

      <main className="relative z-10 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-14">{children}</div>
      </main>

      <Footer />
    </div>
  );
}
