/**
 * Funciones puras de cálculo de fuerza, progresión y validación de rutas.
 */

/** Fórmula de Epley para estimar 1RM (aplica para 1..12 repeticiones). */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (reps === 1 || reps > 12) return weightKg;
  return parseFloat((weightKg * (1 + reps / 30)).toFixed(2));
}

/** Sugiere carga siguiente según RPE (RPE <= 8 progresa +2.5 kg, RPE 9 mantiene, RPE 10 baja -2.5 kg). */
export function calcProgression(lastWeight: number, lastRpe: number | null): {
  weight: number;
  dir: "up" | "hold" | "down";
} {
  if (lastRpe === null || lastRpe <= 8) {
    return { weight: Math.round((lastWeight + 2.5) * 4) / 4, dir: "up" };
  }
  if (lastRpe === 9) {
    return { weight: lastWeight, dir: "hold" };
  }
  return { weight: Math.max(0, Math.round((lastWeight - 2.5) * 4) / 4), dir: "down" };
}

/** Permite solo rutas internas relativas sin protocol-relative bypass (//evil.com). */
export function isSafeInternalRedirect(next: string | null | undefined): next is string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//");
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Valida formato UUID v1-v5 antes de consultar Postgres. */
export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}
