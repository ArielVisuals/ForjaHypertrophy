import { useState, useEffect, useRef, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { createPortal } from "react-dom";

interface RestTimerProps {
  duration: number;
  onComplete?: () => void;
  onSkip?: () => void;
}

export function RestTimer({ duration, onComplete, onSkip }: RestTimerProps) {
  const [totalDuration, setTotalDuration] = useState(duration);
  const [timeLeft, setTimeLeft]           = useState(duration);
  const [isRunning, setIsRunning]         = useState(true);
  const intervalRef  = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const onCompleteRef = useRef(onComplete);
  const onSkipRef     = useRef(onSkip);
  useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);
  useEffect(() => { onSkipRef.current     = onSkip;     }, [onSkip]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSkipRef.current?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const R = 72;
  const circumference = 2 * Math.PI * R;
  const progress    = timeLeft / totalDuration;
  const dashOffset  = circumference * (1 - progress);
  const isUrgent    = timeLeft <= 10;
  const ringColor   = isUrgent ? "#f97316" : "#3b82f6";

  useEffect(() => {
    if (!isRunning) return;
    intervalRef.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setIsRunning(false);
          onCompleteRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  const adjustTime = useCallback((delta: number) => {
    setTimeLeft(prev => Math.max(5, prev + delta));
    setTotalDuration(prev => Math.max(5, prev + delta));
  }, []);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const overlay = (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Temporizador de descanso"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md overscroll-contain"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: shouldReduceMotion ? 0.05 : 0.18 }}
    >
      <motion.div
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.05 : 0.22, ease: [0.23, 1, 0.32, 1] }}
        style={{ width: "min(384px, calc(100vw - 2rem))" }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="w-full p-8 rounded-3xl bg-[#0D0D0F] border border-white/15 shadow-2xl shadow-black/80 flex flex-col items-center gap-6">

          <p className="text-xs font-black text-white/65 uppercase tracking-[0.28em]">DESCANSO</p>

          {/* Ring + time */}
          <div className="relative w-48 h-48 flex-shrink-0">
            <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
              <motion.circle
                cx="90" cy="90" r={R}
                fill="none"
                stroke={ringColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{ filter: `drop-shadow(0 0 12px ${ringColor}99)` }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.5, ease: "linear" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1" aria-live="polite">
              <span className={`text-6xl font-black tabular-nums leading-none transition-colors duration-300 ${isUrgent ? "text-orange-400" : "text-white"}`}>
                {fmt(timeLeft)}
              </span>
              {!isRunning && timeLeft > 0 && (
                <span className="text-xs font-black text-white/65 uppercase tracking-widest">PAUSA</span>
              )}
              {timeLeft === 0 && (
                <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">LISTO</span>
              )}
            </div>
          </div>

          {/* Adjust */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => adjustTime(-30)}
              aria-label="Restar 30 segundos"
              className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/15 text-white/80 font-black text-sm hover:text-white hover:border-white/30 active:scale-[0.97] transition-colors cursor-pointer"
            >
              −30
            </button>
            <span className="text-[11px] font-black text-white/60 uppercase tracking-widest">AJUSTAR</span>
            <button
              type="button"
              onClick={() => adjustTime(30)}
              aria-label="Sumar 30 segundos"
              className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/15 text-white/80 font-black text-sm hover:text-white hover:border-white/30 active:scale-[0.97] transition-colors cursor-pointer"
            >
              +30
            </button>
          </div>

          {/* Controls */}
          <div className="flex gap-3 w-full">
            <button
              type="button"
              onClick={() => setIsRunning(r => !r)}
              className="flex-1 min-h-[48px] py-3.5 rounded-2xl bg-white/[0.06] border border-white/15 text-white/80 font-black text-xs uppercase tracking-widest hover:text-white hover:border-white/30 active:scale-[0.97] transition-colors cursor-pointer"
            >
              {isRunning ? "PAUSAR" : "REANUDAR"}
            </button>
            <button
              type="button"
              onClick={() => onSkipRef.current?.()}
              className="flex-1 min-h-[48px] py-3.5 rounded-2xl bg-blue-600 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-600/25 hover:bg-blue-500 active:scale-[0.97] transition-colors cursor-pointer"
            >
              SALTAR
            </button>
          </div>

        </div>
      </motion.div>
    </motion.div>
  );

  return createPortal(overlay, document.body);
}
