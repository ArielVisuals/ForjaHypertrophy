import { describe, it, expect } from "vitest";
import { estimateOneRepMax, calcProgression, isSafeInternalRedirect, isValidUuid } from "../trainingMath";

describe("estimateOneRepMax (Epley)", () => {
  it("returns raw weight for 1 rep", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it("calculates Epley 1RM for 2..12 reps", () => {
    expect(estimateOneRepMax(100, 5)).toBe(116.67);
    expect(estimateOneRepMax(80, 12)).toBe(112);
  });

  it("does not extrapolate above 12 reps", () => {
    expect(estimateOneRepMax(60, 15)).toBe(60);
  });
});

describe("calcProgression", () => {
  it("increases by 2.5kg when RPE <= 8 or null", () => {
    expect(calcProgression(80, null)).toEqual({ weight: 82.5, dir: "up" });
    expect(calcProgression(80, 8)).toEqual({ weight: 82.5, dir: "up" });
  });

  it("holds weight at RPE 9", () => {
    expect(calcProgression(80, 9)).toEqual({ weight: 80, dir: "hold" });
  });

  it("reduces by 2.5kg at RPE 10 without going below 0", () => {
    expect(calcProgression(80, 10)).toEqual({ weight: 77.5, dir: "down" });
    expect(calcProgression(1, 10)).toEqual({ weight: 0, dir: "down" });
  });
});

describe("isSafeInternalRedirect", () => {
  it("allows internal relative paths", () => {
    expect(isSafeInternalRedirect("/dashboard")).toBe(true);
    expect(isSafeInternalRedirect("/workout?day=1")).toBe(true);
  });

  it("blocks protocol-relative and external URLs", () => {
    expect(isSafeInternalRedirect("//evil.com")).toBe(false);
    expect(isSafeInternalRedirect("https://evil.com")).toBe(false);
    expect(isSafeInternalRedirect(null)).toBe(false);
    expect(isSafeInternalRedirect("")).toBe(false);
  });
});

describe("isValidUuid", () => {
  it("validates standard UUID v4 strings and rejects malformed ids", () => {
    expect(isValidUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidUuid("id-invalido")).toBe(false);
    expect(isValidUuid(null)).toBe(false);
  });
});
