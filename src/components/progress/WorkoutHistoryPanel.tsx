import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { MUSCLE_GROUP_LABELS } from "@/lib/constants/programs";

interface ExerciseGroup {
  name: string;
  muscleGroup: string;
  sets: number;
  volume: number;
  topWeight: number;
}

interface SessionSet {
  exerciseName: string;
  muscleGroup: string;
  setNumber: number;
  reps: number;
  weightKg: number;
  rpe: number | null;
}

interface WorkoutSession {
  id: string;
  name: string;
  startedAt: string;
  durationMinutes: number | null;
  overallRpe: number | null;
  notes: string | null;
  totalSets: number;
  totalVolume: number;
  exercises: ExerciseGroup[];
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return new Intl.DateTimeFormat("es-MX", { weekday: "short", day: "numeric", month: "short" })
    .format(d)
    .toUpperCase();
}

function daysAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "HOY";
  if (days === 1) return "AYER";
  return `HACE ${days}D`;
}

export function WorkoutHistoryPanel() {
  const [sessions, setSessions]               = useState<WorkoutSession[]>([]);
  const [loading, setLoading]                 = useState(true);
  const [expanded, setExpanded]               = useState<string | null>(null);
  const [sessionSets, setSessionSets]         = useState<Record<string, SessionSet[]>>({});
  const [loadingSets, setLoadingSets]         = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId]           = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    fetch("/api/workouts?action=history")
      .then(r => r.json())
      .then(setSessions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const deleteSession = async (sessionId: string) => {
    setDeletingId(sessionId);
    try {
      const res = await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", sessionId }),
      });
      if (res.ok) {
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        if (expanded === sessionId) setExpanded(null);
        setConfirmDeleteId(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const toggleExpand = async (sessionId: string) => {
    if (expanded === sessionId) {
      setExpanded(null);
      return;
    }
    setExpanded(sessionId);
    if (!sessionSets[sessionId]) {
      setLoadingSets(sessionId);
      try {
        const r = await fetch(`/api/workouts?action=session-sets&sessionId=${sessionId}`);
        const data = await r.json();
        setSessionSets(prev => ({ ...prev, [sessionId]: data }));
      } catch {
        setSessionSets(prev => ({ ...prev, [sessionId]: [] }));
      } finally {
        setLoadingSets(null);
      }
    }
  };

  if (loading) {
    return (
      <div className="p-8 rounded-3xl bg-[#0A0A0B] border border-white/10 space-y-3 animate-pulse">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 bg-white/[0.04] rounded-2xl" />
        ))}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="p-10 rounded-3xl bg-[#0A0A0B] border border-white/10 text-center">
        <p className="text-xs font-black text-white/70 uppercase tracking-[0.2em]">Sin sesiones registradas</p>
        <p className="text-xs font-medium text-white/55 mt-2">Completa tu primer entrenamiento para ver el historial.</p>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-[#0A0A0B] border border-white/10 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-black text-white/70 uppercase tracking-[0.2em]">Historial de sesiones</p>
          <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider mt-0.5 tabular-nums">{sessions.length} sesiones completadas</p>
        </div>
        <div className="px-3 py-1.5 rounded-full bg-blue-600/15 border border-blue-500/30">
          <span className="text-[11px] font-black text-blue-300 uppercase tracking-wider tabular-nums">{sessions.length} total</span>
        </div>
      </div>

      {sessions.map((session, i) => {
        const isConfirming = confirmDeleteId === session.id;
        const isExpanded = expanded === session.id;
        return (
          <motion.div
            key={session.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, delay: shouldReduceMotion ? 0 : i * 0.03 }}
          >
            {/* Session row */}
            <div className="w-full flex items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-colors">
              <button
                type="button"
                onClick={() => toggleExpand(session.id)}
                aria-expanded={isExpanded}
                className="flex-1 min-w-0 flex items-center gap-3 sm:gap-4 text-left cursor-pointer min-h-[44px]"
              >
                {/* Date badge */}
                <div className="shrink-0 text-center w-14">
                  <p className="text-[11px] font-black text-white/60 uppercase tracking-wider leading-none">{daysAgo(session.startedAt)}</p>
                  <p className="text-[11px] font-bold text-white/55 uppercase mt-1">{formatDate(session.startedAt)}</p>
                </div>

                <div className="w-[1px] h-8 bg-white/10 shrink-0" />

                {/* Session name */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-black text-white uppercase tracking-tight truncate">{session.name}</p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    {session.exercises.slice(0, 3).map(ex => (
                      <span key={ex.name} className="text-[11px] font-medium text-white/60 truncate">
                        {ex.name.split(" ").slice(0, 2).join(" ")}
                      </span>
                    ))}
                    {session.exercises.length > 3 && (
                      <span className="text-[11px] font-bold text-white/55">+{session.exercises.length - 3}</span>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="text-right hidden sm:block shrink-0">
                  <p className="text-xs font-black text-white/80 tabular-nums">
                    {session.totalVolume > 0
                      ? `${(session.totalVolume / 1000).toFixed(1)}T`
                      : `${session.totalSets} sets`}
                  </p>
                  <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider tabular-nums">
                    {session.durationMinutes ? `${session.durationMinutes} min` : ""}
                  </p>
                </div>

                <svg
                  className={`w-4 h-4 text-white/60 transition-transform duration-200 shrink-0 ${isExpanded ? "rotate-180" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Safe two-step delete */}
              <div className="flex items-center gap-1.5 shrink-0">
                {isConfirming ? (
                  <>
                    <button
                      type="button"
                      onClick={() => deleteSession(session.id)}
                      disabled={deletingId === session.id}
                      className="min-h-[36px] px-2.5 rounded-lg bg-red-600 text-white text-[11px] font-black uppercase tracking-wider hover:bg-red-500 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === session.id ? "…" : "Borrar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      disabled={deletingId === session.id}
                      className="min-h-[36px] px-2.5 rounded-lg bg-white/10 text-white/80 text-[11px] font-bold hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      No
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(session.id)}
                    aria-label={`Eliminar sesión ${session.name}`}
                    title="Eliminar sesión"
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white/55 hover:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Expanded detail */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0.05 : 0.2, ease: [0.23, 1, 0.32, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pt-2 pb-3 px-2 space-y-2">
                    {/* Session stats bar */}
                    <div className="flex items-center gap-6 py-3 px-4 rounded-xl bg-white/[0.03] border border-white/5">
                      <div className="text-center">
                        <p className="text-sm font-black text-white tabular-nums">{session.totalSets}</p>
                        <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">SETS</p>
                      </div>
                      <div className="w-[1px] h-6 bg-white/10" />
                      <div className="text-center">
                        <p className="text-sm font-black text-white tabular-nums">
                          {session.totalVolume > 0 ? `${session.totalVolume.toLocaleString("es-MX")} KG` : "--"}
                        </p>
                        <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">VOLUMEN</p>
                      </div>
                      <div className="w-[1px] h-6 bg-white/10" />
                      <div className="text-center">
                        <p className="text-sm font-black text-white tabular-nums">{session.durationMinutes ?? "--"}</p>
                        <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">MIN</p>
                      </div>
                      {session.overallRpe && (
                        <>
                          <div className="w-[1px] h-6 bg-white/10" />
                          <div className="text-center">
                            <p className="text-sm font-black text-blue-400 tabular-nums">RPE {session.overallRpe}</p>
                            <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">ESFUERZO</p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Session notes */}
                    {session.notes && (
                      <div className="px-4 py-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <p className="text-[11px] font-black text-blue-300 uppercase tracking-[0.2em] mb-1">NOTAS</p>
                        <p className="text-xs font-medium text-white/75 leading-relaxed">{session.notes}</p>
                      </div>
                    )}

                    {/* Exercise breakdown with sets */}
                    {loadingSets === session.id ? (
                      <div className="py-4 text-center text-xs font-bold text-white/60 uppercase tracking-widest">
                        Cargando sets…
                      </div>
                    ) : sessionSets[session.id] ? (
                      (() => {
                        const grouped = sessionSets[session.id].reduce<Record<string, SessionSet[]>>((acc, s) => {
                          if (!acc[s.exerciseName]) acc[s.exerciseName] = [];
                          acc[s.exerciseName].push(s);
                          return acc;
                        }, {});
                        return Object.entries(grouped).map(([exName, sets], j) => (
                          <div key={j} className="rounded-xl bg-white/[0.02] border border-white/5 overflow-hidden">
                            {/* Exercise header */}
                            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06]">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="text-xs font-black text-white/55 w-4 tabular-nums">{j + 1}</span>
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-white uppercase tracking-tight truncate">{exName}</p>
                                  <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">
                                    {MUSCLE_GROUP_LABELS[sets[0].muscleGroup] ?? sets[0].muscleGroup}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-xs font-black text-white/75 tabular-nums">{sets.length} SETS</p>
                                <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider tabular-nums">
                                  TOP {Math.max(...sets.map(s => s.weightKg))} KG
                                </p>
                              </div>
                            </div>
                            {/* Sets table */}
                            <div className="px-4 py-2 space-y-1">
                              <div className="grid grid-cols-4 gap-2 pb-1">
                                {["SET", "KG", "REPS", "RPE"].map(h => (
                                  <span key={h} className="text-[11px] font-black text-white/55 uppercase tracking-wider text-center">{h}</span>
                                ))}
                              </div>
                              {sets.map((s, k) => (
                                <div key={k} className="grid grid-cols-4 gap-2 py-1">
                                  <span className="text-xs font-bold text-white/60 tabular-nums text-center">{s.setNumber}</span>
                                  <span className="text-xs font-black text-white tabular-nums text-center">{s.weightKg}</span>
                                  <span className="text-xs font-black text-white tabular-nums text-center">{s.reps}</span>
                                  <span className="text-xs font-black text-blue-300 tabular-nums text-center">
                                    {s.rpe ?? "—"}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ));
                      })()
                    ) : (
                      session.exercises.map((ex, j) => (
                        <div key={j} className="flex items-center justify-between px-4 py-2.5 rounded-xl">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs font-black text-white/55 w-4 tabular-nums">{j + 1}</span>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-white uppercase tracking-tight truncate">{ex.name}</p>
                              <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">
                                {MUSCLE_GROUP_LABELS[ex.muscleGroup] ?? ex.muscleGroup}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-black text-white/75 tabular-nums">{ex.sets} SETS</p>
                            {ex.topWeight > 0 && (
                              <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider tabular-nums">TOP {ex.topWeight} KG</p>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
