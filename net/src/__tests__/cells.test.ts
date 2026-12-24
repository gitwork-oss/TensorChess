import { describe, expect, it } from "vitest";
import { parseCell } from "../cells.ts";

describe("parseCell", () => {
  it("accepts a valid cell", () => {
    expect(parseCell({ face: 2, index: 40 }, "cell")).toEqual({ face: 2, index: 40 });
  });

  it("rejects non-objects", () => {
    expect(() => parseCell(null, "cell")).toThrow(/cell must be a cell/);
    expect(() => parseCell("x", "cell")).toThrow(/cell must be a cell/);
  });

  it("rejects non-finite face or index numbers", () => {
    expect(() => parseCell({ face: NaN, index: 0 }, "c")).toThrow(/c\.face must be a finite number/);
    expect(() => parseCell({ face: 0, index: Infinity }, "c")).toThrow(
      /c\.index must be a finite number/,
    );
    expect(() => parseCell({ face: "0", index: 0 }, "c")).toThrow(/c\.face must be a finite number/);
  });

  it("rejects face and index out of range", () => {
    expect(() => parseCell({ face: -1, index: 0 }, "c")).toThrow(/c\.face is out of range/);
    expect(() => parseCell({ face: 4, index: 0 }, "c")).toThrow(/c\.face is out of range/);
    expect(() => parseCell({ face: 1.5, index: 0 }, "c")).toThrow(/c\.face is out of range/);
    expect(() => parseCell({ face: 0, index: 64 }, "c")).toThrow(/c\.index is out of range/);
    expect(() => parseCell({ face: 0, index: -1 }, "c")).toThrow(/c\.index is out of range/);
  });
});