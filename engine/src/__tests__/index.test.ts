import { describe, expect, it } from "vitest";
import * as engine from "../index.ts";

describe("engine index", () => {
  it("re-exports the public surface", () => {
    expect(engine.COPY).toBeDefined();
    expect(engine.createGame).toBeTypeOf("function");
    expect(engine.apply).toBeTypeOf("function");
    expect(engine.rankGame).toBeTypeOf("function");
  });
});