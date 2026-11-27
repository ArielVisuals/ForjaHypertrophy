import { motion, useReducedMotion } from "framer-motion";

export const FluidGraphic = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#0A0A0B]">
      {/* Subtle radial accent */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.14) 0%, rgba(16, 185, 129, 0.04) 40%, transparent 72%)",
        }}
      />

      {/* Technical Orbital Ring */}
      <motion.div
        animate={shouldReduceMotion ? undefined : { rotate: 360 }}
        transition={shouldReduceMotion ? undefined : { duration: 40, repeat: Infinity, ease: "linear" }}
        className="absolute w-[min(92%,460px)] aspect-square rounded-full border border-white/10 pointer-events-none"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.85)]" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-1.5 h-1.5 rounded-full bg-emerald-400/75" />
      </motion.div>

      {/* Main Instrument Frame */}
      <div className="relative z-10 w-[min(78%,360px)] aspect-square rounded-3xl border border-white/15 bg-[#101012]/90 shadow-2xl overflow-hidden flex items-center justify-center">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 50%)",
          }}
        />
        <img
          src="/isotipo-512.webp"
          alt="FORJA Isotipo"
          width="512"
          height="512"
          className="relative w-[clamp(100px,38%,150px)] h-auto brightness-110"
        />
      </div>
    </div>
  );
};
