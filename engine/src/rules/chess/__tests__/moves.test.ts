import { describe, expect, it } from "vitest";
import { createGame } from "../../../state/createGame.ts";
import { DEFAULT_TOPOLOGY, neighborCells } from "../../../topology/tetrahedron.ts";
import { legalMovesFor } from "../moves.ts";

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
});
