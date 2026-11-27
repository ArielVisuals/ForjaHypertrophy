import { describe, it, expect } from "vitest";
import {
  nutritionTargetSchema,
  nutritionStapleSchema,
  nutritionFreeLogSchema,
  workoutSetSchema,
  templatePostSchema,
} from "../schemas/api";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("nutrition schemas", () => {
  it("validates targets and free food logs", () => {
    expect(
      nutritionTargetSchema.safeParse({
        action: "update-targets",
        calories: 2600,
        proteinG: 180,
        carbsG: 300,
        fatsG: 70,
      }).success
    ).toBe(true);

    const log = nutritionFreeLogSchema.safeParse({
      mealName: "Pollo con arroz",
      calories: "620",
      proteinG: "48.5",
      carbsG: 70,
      fatsG: 12,
    });
    expect(log.success).toBe(true);
    if (log.success) {
      expect(log.data.calories).toBe("620.00");
      expect(log.data.proteinG).toBe("48.50");
    }

    expect(
      nutritionStapleSchema.safeParse({ action: "add-staple", name: "", calories: 100 }).success
    ).toBe(false);
  });
});

describe("workoutSetSchema", () => {
  it("accepts valid set payloads and rejects invalid UUIDs or out-of-range RPE", () => {
    const valid = workoutSetSchema.safeParse({
      workoutSessionId: VALID_UUID,
      exerciseId: VALID_UUID,
      setNumber: 1,
      reps: 8,
      weightKg: "100",
      rpe: 9,
      completed: true,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.weightKg).toBe("100.00");
    }

    expect(
      workoutSetSchema.safeParse({
        workoutSessionId: "not-a-uuid",
        exerciseId: VALID_UUID,
        setNumber: 1,
        reps: 8,
      }).success
    ).toBe(false);

    expect(
      workoutSetSchema.safeParse({
        workoutSessionId: VALID_UUID,
        exerciseId: VALID_UUID,
        setNumber: 1,
        reps: 8,
        rpe: 12,
      }).success
    ).toBe(false);
  });
});

describe("templatePostSchema", () => {
  it("requires non-empty name and at least one exercise", () => {
    expect(
      templatePostSchema.safeParse({
        name: "Push A",
        exercises: [{ id: VALID_UUID, name: "Bench Press", muscleGroup: "chest" }],
      }).success
    ).toBe(true);

    expect(
      templatePostSchema.safeParse({ name: "Push A", exercises: [] }).success
    ).toBe(false);
  });
});
