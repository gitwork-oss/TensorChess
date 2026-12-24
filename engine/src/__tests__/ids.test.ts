import { describe, expect, it } from "vitest";
import { cellKey, opponentOf, parseCellKey, sameCell } from "../ids.ts";

describe("ids", () => {
  it("round-trips cell keys", () => {
    const cell = { face: 2, index: 14 };
    expect(parseCellKey(cellKey(cell))).toEqual(cell);
  });

  it("switches opponents", () => {
    expect(opponentOf("white")).toBe("black");
    expect(opponentOf("black")).toBe("white");
  });

  it("compares cells", () => {
    expect(sameCell({ face: 0, index: 1 }, { face: 0, index: 1 })).toBe(true);
    expect(sameCell({ face: 0, index: 1 }, { face: 1, index: 1 })).toBe(false);
  });
});