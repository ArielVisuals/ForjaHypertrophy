import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { MUSCLE_GROUP_LABELS } from "@/lib/constants/programs";

interface TimelinePoint {
  date: string;
  maxWeight: number;
  totalVolume: number;
  estimated1RM: number;
  totalSets: number;
}

interface ExerciseHistoryDrawerProps {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: string;
  historicalMax?: number;
  estimatedOneRM?: number;
  onClose: () => void;
}

function fmt(date: string) {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" })
    .format(new Date(date + "T12:00:00"));
}

export function ExerciseHistoryDrawer({
  exerciseId,
  exerciseName,
  muscleGroup,
  historicalMax,
  estimatedOneRM,
  onClose,
}: ExerciseHistoryDrawerProps) {
  const [data, setData] = useState<TimelinePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"1rm" | "vol">("1rm");
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    fetch(`/api/exercises?action=timeline&exerciseId=${exerciseId}`)
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setData(d); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [exerciseId]);

  const chartData = data.map(p => ({
    date:  fmt(p.date),
    "1RM": p.estimated1RM,
    "VOL": Math.round(p.totalVolume / 1000 * 10) / 10,
  }));

  const metric     = view === "1rm" ? "1RM" : "VOL";
  const unit       = view === "1rm" ? "KG" : "T";
  const chartColor = "#3b82f6";

  const trend = data.length >= 2
    ? data[data.length - 1].estimated1RM - data[0].estimated1RM
    : null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="history-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.05 : 0.2 }}
        className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm overscroll-contain"
        onClick={onClose}
      />

      <motion.div
        key="history-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-history-title"
        initial={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
        animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { y: "100%" }}
        transition={{ ease: [0.32, 0.72, 0, 1], duration: shouldReduceMotion ? 0.05 : 0.28 }}
        className="fixed bottom-0 left-0 right-0 z-[90] max-h-[85vh] overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
      >
        <div className="bg-[#0A0A0B] border-t border-white/15 rounded-t-3xl p-6 sm:p-8 space-y-6">

          {/* Handle */}
          <div className="flex justify-center -mt-2 mb-2">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-black text-blue-400 uppercase tracking-[0.25em]">
                {MUSCLE_GROUP_LABELS[muscleGroup] ?? muscleGroup}
              </p>
              <h2 id="exercise-history-title" className="text-2xl font-black text-white uppercase tracking-tight truncate">{exerciseName}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar historial"
              className="w-11 h-11 shrink-0 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:border-white/30 transition-colors cursor-pointer font-black"
            >
              ✕
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-center">
              <p className="text-[11px] font-black text-white/60 uppercase tracking-wider mb-1">RÉCORD</p>
              <p className="text-lg font-black text-white tabular-nums">
                {historicalMax ?? "--"}<span className="text-xs text-white/60 ml-0.5">KG</span>
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-blue-500/25 text-center">
              <p className="text-[11px] font-black text-white/60 uppercase tracking-wider mb-1">1RM EST.</p>
              <p className="text-lg font-black text-blue-400 tabular-nums">
                {estimatedOneRM ?? "--"}<span className="text-xs text-blue-300/80 ml-0.5">KG</span>
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 text-center">
              <p className="text-[11px] font-black text-white/60 uppercase tracking-wider mb-1">SESIONES</p>
              <p className="text-lg font-black text-white tabular-nums">{data.length}</p>
            </div>
          </div>

          {/* Chart */}
          {loading ? (
            <div className="h-40 animate-pulse bg-white/[0.03] rounded-2xl" />
          ) : data.length === 0 ? (
            <div className="h-40 flex items-center justify-center">
              <p className="text-xs font-bold text-white/60 uppercase tracking-widest">Sin historial registrado</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* View toggle */}
              <div className="flex items-center justify-between">
                <div className="flex gap-1 p-1 bg-white/5 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setView("1rm")}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer ${view === "1rm" ? "bg-blue-600 text-white" : "text-white/65 hover:text-white"}`}
                  >1RM Est.</button>
                  <button
                    type="button"
                    onClick={() => setView("vol")}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer ${view === "vol" ? "bg-blue-600 text-white" : "text-white/65 hover:text-white"}`}
                  >Volumen</button>
                </div>
                {trend !== null && (
                  <span className={`text-xs font-black uppercase tracking-wider tabular-nums ${trend >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {trend >= 0 ? "+" : ""}{trend} KG TOTAL
                  </span>
                )}
              </div>

              <ResponsiveContainer width="100%" height={140}>
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="exGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartColor} stopOpacity={0.25} />
                      <stop offset="100%" stopColor={chartColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 10, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={v => `${v}${unit}`}
                  />
                  <Tooltip
                    contentStyle={{ background: "#111", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "12px", padding: "8px 12px" }}
                    labelStyle={{ color: "rgba(255,255,255,0.7)", fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em" }}
                    itemStyle={{ color: "#60a5fa", fontSize: 11, fontWeight: 900 }}
                    formatter={(v: any) => [`${v} ${unit}`, metric]}
                  />
                  <Area
                    type="monotone"
                    dataKey={metric}
                    stroke={chartColor}
                    strokeWidth={2}
                    fill="url(#exGrad)"
                    dot={{ fill: chartColor, r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: chartColor }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Recent sessions table */}
          {data.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-black text-white/60 uppercase tracking-[0.25em]">ÚLTIMAS SESIONES</p>
              <div className="space-y-1.5">
                {[...data].reverse().slice(0, 5).map((p, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10">
                    <div>
                      <p className="text-xs font-black text-white uppercase tracking-tight">{fmt(p.date)}</p>
                      <p className="text-[11px] font-bold text-white/60 uppercase tracking-wider">{p.totalSets} SETS</p>
                    </div>
                    <div className="flex items-center gap-4 text-right">
                      <div>
                        <p className="text-xs font-black text-white tabular-nums">{p.maxWeight} KG</p>
                        <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">TOP SET</p>
                      </div>
                      <div>
                        <p className="text-xs font-black text-blue-400 tabular-nums">{p.estimated1RM} KG</p>
                        <p className="text-[11px] font-bold text-white/55 uppercase tracking-wider">1RM EST.</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
