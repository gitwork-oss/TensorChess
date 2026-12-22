import { describe, expect, it } from "vitest";
import { createGame, pieceAt } from "../../state/createGame.ts";
import { legalMovesFor } from "../../rules/chess/moves.ts";
import { DEFAULT_TOPOLOGY } from "../../topology/tetrahedron.ts";
import { apply, legalCommands } from "../turn.ts";
import { scorePlayer } from "../score.ts";

describe("turn pipeline", () => {
  it("plays a chess move, optional buy, and skip twist", () => {
    let state = createGame();
    expect(state.phase).toBe("chess");
    expect(legalCommands(state).length).toBeGreaterThan(0);

    const pawn = state.pieces.find(
      (piece) => piece.owner === "white" && piece.kind === "pawn",
    );
    expect(pawn).toBeTruthy();
    if (!pawn) {
      return;
    }

    const moves = legalMovesFor(state, pawn);
    expect(moves.length).toBeGreaterThan(0);
    state = apply(state, { type: "MovePiece", from: pawn.cell, to: moves[0] });
    expect(pieceAt(state, moves[0])?.id).toBe(pawn.id);
    expect(["buy", "twist"]).toContain(state.phase);

    if (state.phase === "buy") {
      state = apply(state, { type: "SkipBuy" });
    }
    expect(state.phase).toBe("twist");

    const whiteScore = scorePlayer(state, "white");
    expect(whiteScore.coherence).toHaveLength(4);
    expect(Number.isFinite(whiteScore.total)).toBe(true);

    state = apply(state, { type: "SkipTwist" });
    expect(state.current).toBe("black");
    expect(state.phase).toBe("chess");
  });

  it("allows skipping chess only when no move is legal", () => {
    const state = createGame();
    expect(() => apply(state, { type: "SkipChess" })).toThrow(/no move is legal/);
    expect(legalCommands(state).some((command) => command.type === "SkipChess")).toBe(false);

    const boxed = {
      ...state,
      pieces: DEFAULT_TOPOLOGY.cells.map((cell, index) => ({
        id: `white-${index}`,
        owner: "white" as const,
        kind: index === 0 ? ("king" as const) : ("pawn" as const),
        cell: { face: cell.face, index: cell.index },
      })),
    };
    expect(legalCommands(boxed)).toEqual([{ type: "SkipChess" }]);
    const skipped = apply(boxed, { type: "SkipChess" });
    expect(skipped.phase).toBe("twist");
  });
});
