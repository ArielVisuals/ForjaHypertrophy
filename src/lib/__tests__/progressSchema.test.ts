import { describe, it, expect } from "vitest";
import { progressSchema } from "../schemas/progress";

describe("progressSchema", () => {
  it("accepts valid weight, optional measures, and valid base64 photo", () => {
    const parsed = progressSchema.safeParse({
      weightKg: 82.5,
      armLeftCm: 38.2,
      sleepQuality: 8,
      photoUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.weightKg).toBe("82.50");
      expect(parsed.data.armLeftCm).toBe("38.20");
    }
  });

  it("strips unknown fields (prevents mass-assignment)", () => {
    const parsed = progressSchema.safeParse({
      weightKg: 75,
      userId: "victim-id",
      role: "coach",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect("userId" in parsed.data).toBe(false);
      expect("role" in parsed.data).toBe(false);
    }
  });

  it("rejects non-positive weight and invalid photoUrl", () => {
    expect(progressSchema.safeParse({ weightKg: 0 }).success).toBe(false);
    expect(
      progressSchema.safeParse({
        weightKg: 75,
        photoUrl: "https://evil.com/payload.svg",
      }).success
    ).toBe(false);
  });
});
