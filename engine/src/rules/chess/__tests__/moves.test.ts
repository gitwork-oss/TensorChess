import { describe, expect, it } from "vitest";
import { createGame } from "../../../state/createGame.ts";
import { DEFAULT_TOPOLOGY, neighborCells } from "../../../topology/tetrahedron.ts";
import { graphDistanceCells, isLegalMove, legalMovesFor } from "../moves.ts";

describe("chess moves", () => {
  it("allows moves across a shared face edge", () => {
    const state = createGame();
    const king = state.pieces.find((piece) => piece.owner === "white" && piece.kind === "king");
    expect(king).toBeTruthy();
    if (!king) {
      return;
    }

    const openState = {
      ...state,
      pieces: [king],
    };
    const moves = legalMovesFor(openState, king);
    expect(moves.length).toBeGreaterThan(0);

    const crossFaceCells = DEFAULT_TOPOLOGY.cells.filter((cell) =>
      neighborCells(DEFAULT_TOPOLOGY, cell).some((other) => other.face !== cell.face),
    );
    expect(crossFaceCells.length).toBeGreaterThan(0);

    const edgeKing = {
      ...king,
      cell: { face: crossFaceCells[0].face, index: crossFaceCells[0].index },
    };
    const edgeMoves = legalMovesFor({ ...openState, pieces: [edgeKing] }, edgeKing);
    expect(edgeMoves.some((move) => move.face !== edgeKing.cell.face)).toBe(true);
  });

  it("validates move ownership and sliding dead ends", () => {
    const state = createGame();
    const rook = state.pieces.find((piece) => piece.owner === "white" && piece.kind === "rook");
    expect(rook).toBeTruthy();
    if (!rook) {
      return;
    }

    expect(isLegalMove(state, rook.cell, rook.cell)).toBe(false);
    expect(isLegalMove({ ...state, current: "black" }, rook.cell, rook.cell)).toBe(false);
    expect(isLegalMove(state, { face: 9, index: 0 }, rook.cell)).toBe(false);

  });

  it("stops graph distance when dequeue returns falsy", () => {
    const start = DEFAULT_TOPOLOGY.cells[0];
    const cell = { face: start.face, index: start.index };
  const queue: typeof cell[] = [cell];
  const original = Array.prototype.shift;
  Array.prototype.shift = function shiftOnce(this: typeof queue) {
    Array.prototype.shift = original;
    this.splice(0, 1);
    return undefined;
  };
  try {
    expect(graphDistanceCells(DEFAULT_TOPOLOGY, cell, 1)).toEqual([]);
  } finally {
    Array.prototype.shift = original;
  }
  });
});
