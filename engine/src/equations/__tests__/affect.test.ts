import { describe, expect, it } from "vitest";
import {
  fearEquation,
  hateEquation,
  jealousyEquation,
  loveEquation,
  loyaltyEquation,
  respectEquation,
} from "../affect.ts";
import { heaviside, num } from "../types.ts";

describe("affect equations", () => {
  it("uses defaults and event spikes", () => {
    const ctx = {
      t: 1,
      params: {},
      events: [
        { t: 0, kind: "buy", value: 10 },
        { t: 2, kind: "capture", value: 1 },
      ],
    };
    expect(loveEquation.evaluate(ctx).value).toBeGreaterThan(0);
    expect(hateEquation.evaluate({ ...ctx, events: [{ t: 0, kind: "rent", value: 4 }] })
      .value).toBeGreaterThan(0);
    expect(loyaltyEquation.evaluate({ t: 0, params: { L: 10, H: 2 }, events: [] }).value).toBeGreaterThan(
      0,
    );
    expect(respectEquation.evaluate(ctx).value).toBeGreaterThan(0);
    expect(fearEquation.evaluate({ t: 0, params: {}, events: [] }).value).toBeGreaterThan(0);
  });

  it("guards jealousy when the denominator is zero", () => {
    expect(
      jealousyEquation.evaluate({ t: 0, params: { L: 5, U: 2, T: 0, S: 0 }, events: [] }).value,
    ).toBe(0);
  });
});

describe("equation types helpers", () => {
  it("reads numeric params and steps time", () => {
    expect(num({ x: 2 }, "x", 0)).toBe(2);
    expect(num({ x: Number.NaN }, "x", 7)).toBe(7);
    expect(num({}, "missing", 3)).toBe(3);
    expect(heaviside(1)).toBe(1);
    expect(heaviside(-1)).toBe(0);
  });
});