import { z } from "zod";

const numDecimal = (min: number, max: number) =>
  z.coerce.number().finite().min(min).max(max).transform((v) => v.toFixed(2));

const optionalDecimal = (min: number, max: number) =>
  z.coerce.number().finite().min(min).max(max).optional().nullable()
    .transform((v) => (v === null || v === undefined ? undefined : v.toFixed(2)));

export const nutritionTargetSchema = z.object({
  action: z.literal("update-targets"),
  calories: z.coerce.number().int().min(500).max(20000),
  proteinG: z.coerce.number().int().min(0).max(1500),
  carbsG: z.coerce.number().int().min(0).max(2500),
  fatsG: z.coerce.number().int().min(0).max(1000),
});

export const nutritionStapleSchema = z.object({
  action: z.literal("add-staple"),
  name: z.string().trim().min(1, "Nombre requerido").max(160),
  calories: numDecimal(0, 20000),
  proteinG: optionalDecimal(0, 1500),
  carbsG: optionalDecimal(0, 2500),
  fatsG: optionalDecimal(0, 1000),
});

export const nutritionPlanMealSchema = z.object({
  action: z.literal("log-plan-meal"),
  mealPlanMealId: z.string().uuid("ID de comida inválido"),
});

export const nutritionFreeLogSchema = z.object({
  mealName: z.string().trim().min(1, "Nombre requerido").max(160),
  calories: numDecimal(0, 20000),
  proteinG: optionalDecimal(0, 1500),
  carbsG: optionalDecimal(0, 2500),
  fatsG: optionalDecimal(0, 1000),
});

export const workoutSetSchema = z.object({
  workoutSessionId: z.string().uuid("workoutSessionId inválido"),
  exerciseId: z.string().uuid("exerciseId inválido"),
  setNumber: z.coerce.number().int().min(1).max(50),
  reps: z.coerce.number().int().min(0).max(500),
  weightKg: z.coerce.number().finite().min(0).max(1500).optional().nullable()
    .transform((v) => (v === null || v === undefined ? null : v.toFixed(2))),
  restSeconds: z.coerce.number().int().min(0).max(3600).optional().nullable(),
  rpe: z.coerce.number().int().min(0).max(10).optional().nullable(),
  completed: z.boolean().optional(),
});

export const templatePostSchema = z.object({
  name: z.string().trim().min(1, "Nombre requerido").max(120),
  exercises: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        name: z.string().trim().min(1).max(160),
        muscleGroup: z.string().trim().min(1).max(40),
      })
    )
    .min(1, "Incluye al menos un ejercicio")
    .max(40),
});
