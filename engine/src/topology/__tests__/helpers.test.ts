import { describe, expect, it } from "vitest";
import { bucketList } from "../tetrahedron.ts";
import { permuteKey } from "../twist.ts";
import { depthAt } from "../../rules/chess/moves.ts";

describe("topology helpers", () => {
  it("falls back when lookup maps miss", () => {
    expect(bucketList(new Map(), "edge")).toEqual([]);
    const edges = new Map<string, string[]>([["edge", ["0:0"]]]);
    expect(bucketList(edges, "edge")).toEqual(["0:0"]);

    expect(permuteKey(new Map(), "1:2")).toBe("1:2");
    const permutation = new Map([["1:2", "3:4"]]);
    expect(permuteKey(permutation, "1:2")).toBe("3:4");

    expect(depthAt(new Map(), "0:0")).toBe(0);
    const seen = new Map([["0:0", 2]]);
    expect(depthAt(seen, "0:0")).toBe(2);
  });
});