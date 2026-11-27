import { useState } from "react";
import { isSafeInternalRedirect } from "@/lib/trainingMath";

/**
 * Formulario de acceso propio (login / registro). Envia a /api/auth/* y
 * redirige segun la respuesta del servidor. Errores genericos: el backend
 * no revela si un correo existe.
 */

interface AuthFormProps {
  mode: "login" | "register";
  /** Ruta a la que volver tras iniciar sesion (query ?next=) */
  next?: string | null;
}

export function AuthForm({ mode, next }: AuthFormProps) {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isCoach, setIsCoach] = useState(false);
  const [coachCode, setCoachCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegister = mode === "register";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (isRegister && password !== confirm) {
      return setError("Las contraseñas no coinciden");
    }
    if (isRegister && password.length < 8) {
      return setError("La contraseña necesita al menos 8 caracteres");
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isRegister
            ? { displayName, email, password, ...(isCoach && coachCode ? { coachCode } : {}) }
            : { email, password }
        ),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? "Algo salio mal. Intenta de nuevo.");
      window.location.href = isSafeInternalRedirect(next)
        ? next
        : body?.redirect ?? "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo salio mal. Intenta de nuevo.");
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl bg-white/[0.03] border border-white/[0.08] px-4 py-3.5 text-sm font-bold text-white placeholder:text-white/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500/60 focus:bg-white/[0.05] transition-colors";

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {isRegister && (
        <div>
          <label htmlFor="displayName" className="block text-[11px] font-black text-white/65 uppercase tracking-[0.22em] mb-2">
            Tu nombre
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="Como te llama tu entrenador"
            autoComplete="name"
            required
            className={inputClass}
          />
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-[11px] font-black text-white/65 uppercase tracking-[0.22em] mb-2">
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          autoComplete="email"
          spellCheck={false}
          required
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-[11px] font-black text-white/65 uppercase tracking-[0.22em] mb-2">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder={isRegister ? "Minimo 8 caracteres" : "Tu contraseña"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            className={`${inputClass} pr-20`}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] px-3 text-[11px] font-black text-white/70 hover:text-white uppercase tracking-wider transition-colors"
          >
            {showPassword ? "Ocultar" : "Ver"}
          </button>
        </div>
      </div>

      {isRegister && (
        <div>
          <label htmlFor="confirm" className="block text-[11px] font-black text-white/65 uppercase tracking-[0.22em] mb-2">
            Confirma tu contraseña
          </label>
          <input
            id="confirm"
            name="confirm"
            type={showPassword ? "text" : "password"}
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            placeholder="Repitela"
            autoComplete="new-password"
            required
            className={inputClass}
          />
        </div>
      )}

      {isRegister && (
        <div className="space-y-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={isCoach}
            onClick={() => setIsCoach(!isCoach)}
            className="flex items-center gap-2.5 min-h-[44px] text-xs font-black uppercase tracking-widest text-white/70 hover:text-white transition-colors"
          >
            <span className={`w-5 h-5 rounded border flex items-center justify-center text-[11px] transition-colors ${
              isCoach ? "bg-blue-600/40 border-blue-500/70 text-white" : "border-white/30"
            }`}>
              {isCoach ? "✓" : ""}
            </span>
            Soy entrenador
          </button>
          {isCoach && (
            <input
              id="coachCode"
              name="coachCode"
              type="text"
              value={coachCode}
              onChange={e => setCoachCode(e.target.value)}
              placeholder="Codigo de invitacion de entrenador"
              aria-label="Codigo de invitacion de entrenador"
              autoComplete="off"
              className={inputClass}
            />
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-black text-red-400 uppercase tracking-wider">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[48px] py-4 rounded-xl text-xs font-black uppercase tracking-[0.2em] bg-blue-600 text-white hover:bg-blue-500 active:scale-[0.99] transition-colors disabled:opacity-50 shadow-lg shadow-blue-600/20"
      >
        {submitting ? "Un momento…" : isRegister ? "Crear cuenta" : "Entrar"}
      </button>

      <p className="text-center text-xs font-bold text-white/65 tracking-wide pt-1">
        {isRegister ? (
          <>¿Ya tienes cuenta? <a href="/login" className="inline-block py-2 px-1 text-blue-400 underline underline-offset-2 hover:text-blue-300 transition-colors">Inicia sesión</a></>
        ) : (
          <>¿Primera vez en FORJA? <a href="/register" className="inline-block py-2 px-1 text-blue-400 underline underline-offset-2 hover:text-blue-300 transition-colors">Crea tu cuenta</a></>
        )}
      </p>
      {!isRegister && (
        <p className="text-center text-xs font-bold text-white/65 tracking-wide">
          <a href="/forgot-password" className="inline-block py-2 px-2 underline underline-offset-2 hover:text-white transition-colors">¿Olvidaste tu contraseña?</a>
        </p>
      )}
    </form>
  );
}
