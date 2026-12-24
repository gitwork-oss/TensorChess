import { describe, expect, it } from "vitest";
import { EquationRegistry } from "../registry.ts";
import type { Equation } from "../types.ts";

const stub: Equation = {
  id: "test.eq",
  title: "Test",
  formula: "x",
  evaluate: () => ({ value: 1 }),
};

describe("EquationRegistry", () => {
  it("registers and evaluates equations", () => {
    const registry = new EquationRegistry().register(stub);
    expect(registry.get("test.eq")).toBe(stub);
    expect(registry.evaluate("test.eq", { t: 0, params: {}, events: [] }).value).toBe(1);
    expect(registry.ids()).toEqual(["test.eq"]);
  });

  it("rejects duplicate and unknown ids", () => {
    const registry = new EquationRegistry().register(stub);
    expect(() => registry.register(stub)).toThrow(/already registered/);
    expect(() => registry.get("missing")).toThrow(/Unknown equation/);
  });
});