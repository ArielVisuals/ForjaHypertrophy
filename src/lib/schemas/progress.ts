import { z } from "zod";

const optionalMeasure = (min = 0, max = 400) =>
  z.coerce.number().finite().min(min).max(max).optional().nullable()
    .transform((v) => (v === null || v === undefined ? undefined : v.toFixed(2)));

export const progressSchema = z.object({
  weightKg: z.coerce.number().finite().positive("El peso debe ser mayor a 0").max(500).transform((v) => v.toFixed(2)),
  bodyFatPercentage: optionalMeasure(1, 80),
  neckCm: optionalMeasure(10, 150),
  shouldersCm: optionalMeasure(30, 250),
  chestCm: optionalMeasure(30, 250),
  armLeftCm: optionalMeasure(10, 120),
  armRightCm: optionalMeasure(10, 120),
  forearmLeftCm: optionalMeasure(10, 100),
  forearmRightCm: optionalMeasure(10, 100),
  waistCm: optionalMeasure(30, 250),
  hipsCm: optionalMeasure(30, 250),
  thighLeftCm: optionalMeasure(20, 150),
  thighRightCm: optionalMeasure(20, 150),
  calfLeftCm: optionalMeasure(15, 100),
  calfRightCm: optionalMeasure(15, 100),
  sleepQuality: z.coerce.number().int().min(1).max(10).optional().nullable(),
  energyLevel: z.coerce.number().int().min(1).max(10).optional().nullable(),
  stressLevel: z.coerce.number().int().min(1).max(10).optional().nullable(),
  photoUrl: z
    .string()
    .max(1_500_000, "La foto es demasiado pesada")
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Formato de imagen inválido")
    .optional()
    .nullable(),
});
