import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { isRateLimited } from "../rateLimit";

describe("isRateLimited", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests up to limit and blocks subsequent ones", () => {
    const key = "test:limit";
    expect(isRateLimited(key, 3, 60_000)).toBe(false);
    expect(isRateLimited(key, 3, 60_000)).toBe(false);
    expect(isRateLimited(key, 3, 60_000)).toBe(false);
    expect(isRateLimited(key, 3, 60_000)).toBe(true);
  });

  it("isolates buckets by key and resets after windowMs", () => {
    expect(isRateLimited("user-a", 1, 10_000)).toBe(false);
    expect(isRateLimited("user-a", 1, 10_000)).toBe(true);
    expect(isRateLimited("user-b", 1, 10_000)).toBe(false);

    vi.advanceTimersByTime(10_001);
    expect(isRateLimited("user-a", 1, 10_000)).toBe(false);
  });
});
