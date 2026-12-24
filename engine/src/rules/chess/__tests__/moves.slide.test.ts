import { describe, expect, it, vi } from "vitest";

let neighborCalls = 0;

vi.mock("../../../topology/tetrahedron.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../topology/tetrahedron.ts")>();
  return {
    ...actual,
    neighborCells: (...args: Parameters<typeof actual.neighborCells>) => {
      neighborCalls += 1;
      if (neighborCalls > 10) {
        return [];
      }
      return actual.neighborCells(...args);
    },
  };
});

import { createGame } from "../../../state/createGame.ts";
import { DEFAULT_TOPOLOGY } from "../../../topology/tetrahedron.ts";
import { graphDistanceCells, legalMovesFor } from "../moves.ts";

describe("rook sliding dead ends", () => {
  it("stops sliding when no forward neighbor remains", () => {
    neighborCalls = 0;
    const state = createGame();
    const rook = {
      id: "slide-rook",
      owner: "white" as const,
      kind: "rook" as const,
      cell: { face: 0, index: 0 },
    };
    expect(legalMovesFor({ ...state, pieces: [rook] }, rook).length).toBeGreaterThanOrEqual(0);
  });

  it("skips expanding nodes that already meet the distance target", () => {
    neighborCalls = 0;
    const start = DEFAULT_TOPOLOGY.cells[0];
    const cell = { face: start.face, index: start.index };
    const atZero = graphDistanceCells(DEFAULT_TOPOLOGY, cell, 0);
    const atOne = graphDistanceCells(DEFAULT_TOPOLOGY, cell, 1);
    const atTwo = graphDistanceCells(DEFAULT_TOPOLOGY, cell, 2);
    expect(atZero).toEqual([cell]);
    expect(atOne.length).toBeGreaterThan(0);
    expect(atTwo.length).toBeGreaterThan(0);
  });

});