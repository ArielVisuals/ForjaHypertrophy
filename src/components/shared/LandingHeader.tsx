import { signOut } from "@/lib/signOut";

interface LandingHeaderProps {
  isSignedIn: boolean;
}

export const LandingHeader = ({ isSignedIn }: LandingHeaderProps) => {
  return (
    <header className="fixed top-[clamp(1rem,3vw,2rem)] left-0 right-0 z-50 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex justify-center">
        <div className="w-full rounded-full border border-white/10 backdrop-blur-md bg-white/[0.03] shadow-2xl">
          <div className="flex items-center h-16 md:h-20 px-5 md:px-8 lg:px-10 justify-between gap-4 relative">
            <div className="flex items-center gap-3 shrink-0">
              <a href="/" className="flex items-center gap-3 min-h-[44px]">
                <img src="/isotipo-96.webp" alt="" width="96" height="96" className="h-7 md:h-9 w-auto" />
                <span className="text-lg md:text-xl font-extrabold text-white tracking-tighter">FORJA</span>
              </a>
            </div>

            <nav aria-label="Navegación de inicio" className="hidden md:flex items-center lg:absolute lg:left-1/2 lg:-translate-x-1/2">
              <div className="flex items-center gap-5 lg:gap-8">
                <a href="#features" className="min-h-[44px] flex items-center text-white/70 hover:text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors">Características</a>
                <a href="/ejercicios" className="min-h-[44px] flex items-center text-white/70 hover:text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors">Ejercicios</a>
                <a href="#pricing" className="min-h-[44px] flex items-center text-white/70 hover:text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors">Asesoría</a>
                <a href="#about" className="min-h-[44px] flex items-center text-white/70 hover:text-white text-xs font-bold uppercase tracking-[0.18em] transition-colors">Acerca</a>
              </div>
            </nav>

            <div className="flex items-center gap-4 lg:gap-6 shrink-0">
              {!isSignedIn ? (
                <>
                  <a href="/login" className="hidden sm:inline-flex items-center min-h-[44px] px-2 text-xs font-bold text-white/70 hover:text-white uppercase tracking-widest transition-colors">
                    Login
                  </a>
                  <a href="/login" className="sm:hidden flex items-center min-h-[44px] px-5 py-2.5 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/15 text-white text-xs font-black uppercase tracking-widest">
                    Iniciar Sesión
                  </a>
                  <a href="/register" className="group hidden sm:flex items-center gap-3 pl-5 pr-2 py-1.5 min-h-[44px] rounded-full bg-white/[0.08] hover:bg-blue-500/20 backdrop-blur-xl border border-white/15 text-white transition-colors">
                    <span className="text-xs font-black uppercase tracking-widest">Comenzar</span>
                    <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center group-hover:bg-blue-500 transition-colors shadow-lg">
                      <svg className="w-4 h-4 text-black group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
                    </div>
                  </a>
                </>
              ) : (
                <div className="flex items-center gap-4">
                  <a href="/dashboard" className="min-h-[44px] flex items-center text-white/70 hover:text-white font-bold uppercase tracking-widest text-xs transition-colors">Dashboard</a>
                  <button type="button" onClick={signOut} className="min-h-[44px] text-red-400/80 hover:text-red-400 font-bold uppercase tracking-widest text-xs transition-colors cursor-pointer">
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
