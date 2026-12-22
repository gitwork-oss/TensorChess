import { describe, expect, it } from "vitest";
import { createDefaultRegistry } from "../catalog.ts";

describe("LIFE equation registry", () => {
  it("registers handbook affect equations", () => {
    const registry = createDefaultRegistry();
    expect(registry.ids()).toEqual([
      "affect.fear",
      "affect.hate",
      "affect.jealousy",
      "affect.love",
      "affect.loyalty",
      "affect.respect",
    ]);
    const love = registry.evaluate("affect.love", { t: 0, params: {}, events: [] });
    expect(love.value).toBeGreaterThan(0);
  });
});
