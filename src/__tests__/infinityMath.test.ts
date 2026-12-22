import { describe, expect, it } from "vitest";
import { infinityPoint, infinityResidual } from "../infinityMath.ts";

describe("infinity curve", () => {
  it("traces the Gerono lemniscate from breath and chew", () => {
    for (const theta of [0, 0.4, 1.1, Math.PI / 2, 2.4, Math.PI]) {
      expect(Math.abs(infinityResidual(theta))).toBeLessThan(1e-12);
    }
  });

  it("crosses the origin twice each cycle", () => {
    expect(infinityPoint(0)).toEqual({ x: 0, y: 0 });
    expect(infinityPoint(Math.PI).x).toBeCloseTo(0);
    expect(infinityPoint(Math.PI).y).toBeCloseTo(0);
  });
});
