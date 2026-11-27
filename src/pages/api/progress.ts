import type { APIRoute } from "astro";
import { db } from "@/lib/db";
import { bodyMeasurements, workoutSets, workoutSessions, exercises } from "@/lib/db/schema";
import { getPersonalRecords } from "@/lib/db/personalRecords";
import { progressSchema } from "@/lib/schemas/progress";
import { eq, and, desc } from "drizzle-orm";
import { requireUser } from "@/lib/auth";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

export const GET: APIRoute = async (context) => {
  const user = await requireUser(context);
  if (user instanceof Response) return user;

  const [measurements, storedPrs] = await Promise.all([
    db
      .select()
      .from(bodyMeasurements)
      .where(eq(bodyMeasurements.userId, user.id))
      .orderBy(desc(bodyMeasurements.measuredAt))
      .limit(100),
    getPersonalRecords(user.id),
  ]);

  let prs: { exerciseName: string; maxWeight: number; reps: number; date: string }[];

  if (storedPrs.length > 0) {
    prs = storedPrs.map((r) => ({
      exerciseName: r.exerciseName,
      maxWeight: Number(r.weightKg),
      reps: r.reps,
      date: r.achievedAt.toISOString(),
    }));
  } else {
    // Fallback para cuentas con historial previo al tracking en personal_records
    const allSets = await db
      .select({
        weightKg: workoutSets.weightKg,
        reps: workoutSets.reps,
        date: workoutSessions.startedAt,
        exerciseName: exercises.name,
      })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSets.workoutSessionId, workoutSessions.id))
      .innerJoin(exercises, eq(workoutSets.exerciseId, exercises.id))
      .where(and(eq(workoutSessions.userId, user.id), eq(workoutSets.completed, true)))
      .orderBy(desc(workoutSets.weightKg));

    const seen = new Map<string, { exerciseName: string; maxWeight: number; reps: number; date: string }>();
    for (const s of allSets) {
      if (!seen.has(s.exerciseName)) {
        seen.set(s.exerciseName, {
          exerciseName: s.exerciseName,
          maxWeight: Number(s.weightKg ?? 0),
          reps: s.reps,
          date: s.date?.toISOString() ?? new Date().toISOString(),
        });
      }
    }
    prs = Array.from(seen.values());
  }

  return json({ measurements, prs });
};

export const POST: APIRoute = async (context) => {
  const user = await requireUser(context);
  if (user instanceof Response) return user;

  const body = await context.request.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? "Datos de medición inválidos" }, 400);
  }

  const [data] = await db
    .insert(bodyMeasurements)
    .values({ ...parsed.data, userId: user.id })
    .returning();
  return json(data);
};
