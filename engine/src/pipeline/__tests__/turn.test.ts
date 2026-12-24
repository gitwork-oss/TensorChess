import { describe, expect, it, vi } from "vitest";

vi.mock("../../rules/chess/moves.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../rules/chess/moves.ts")>();
  return {
    ...actual,
    isLegalMove: vi.fn((...args: Parameters<typeof actual.isLegalMove>) => actual.isLegalMove(...args)),
  };
});
import { TUNING } from "../../config/tuning.ts";
import { createGame, pieceAt } from "../../state/createGame.ts";
import { isLegalMove, legalMovesFor } from "../../rules/chess/moves.ts";
import { DEFAULT_TOPOLOGY, neighborCells } from "../../topology/tetrahedron.ts";
import { apply, legalCommands } from "../turn.ts";
import { scorePlayer } from "../score.ts";
import type { Command, GameState } from "../../types.ts";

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

    const broke = {
      ...createGame(),
      players: {
        ...createGame().players,
        white: { ...createGame().players.white, cash: 0 },
      },
    };
    const brokePawn = broke.pieces.find((piece) => piece.owner === "white" && piece.kind === "pawn");
    if (brokePawn) {
      const brokeMoves = legalMovesFor(broke, brokePawn);
      if (brokeMoves.length > 0) {
        const landed = apply(broke, {
          type: "MovePiece",
          from: brokePawn.cell,
          to: brokeMoves[0],
        });
        expect(landed.phase).toBe("twist");
      }
    }

    if (state.phase === "buy") {
      state = apply(state, { type: "SkipBuy" });
    }
    expect(state.phase).toBe("twist");

    const whiteScore = scorePlayer(state, "white");
    expect(whiteScore.coherence).toHaveLength(4);
    expect(Number.isFinite(whiteScore.total)).toBe(true);

    state = apply(state, { type: "SkipTwist" });
    expect(state.current).toBe("black");
    expect(state.turn).toBe(1);
    expect(state.phase).toBe("chess");

    const blackTwist = apply(
      { ...state, current: "black", phase: "twist" },
      { type: "SkipTwist" },
    );
    expect(blackTwist.current).toBe("white");
    expect(blackTwist.turn).toBe(2);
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

  it("rejects illegal commands and finishes games at the turn limit", () => {
    const state = createGame();
    expect(() => apply(state, { type: "MovePiece", from: { face: 0, index: 0 }, to: { face: 0, index: 1 } }))
      .toThrow(/Illegal chess move/);
    expect(() =>
      apply({ ...state, phase: "twist" }, { type: "MovePiece", from: { face: 0, index: 0 }, to: { face: 0, index: 1 } }),
    ).toThrow(/chess phase/);
    expect(() =>
      apply({ ...state, phase: "chess" }, { type: "TwistVertex", vertex: 0, direction: 1 }),
    ).toThrow(/twist phase/);
    expect(() =>
      apply({ ...state, phase: "buy" }, { type: "SkipTwist" }),
    ).toThrow(/twist phase/);
    expect(() => apply(state, { type: "SkipBuy" })).toThrow(/buy phase/);
    expect(() => apply({ ...state, phase: "twist" }, { type: "SkipChess" })).toThrow(/chess phase/);

    const ended: GameState = { ...state, phase: "ended", winner: "draw" };
    expect(() => apply(ended, { type: "SkipTwist" })).toThrow(/already over/);
    expect(legalCommands(ended)).toEqual([]);
    expect(() => apply(state, { type: "Unknown" } as unknown as Command)).toThrow(/Unknown command/);

    vi.mocked(isLegalMove).mockReturnValueOnce(true);
    expect(() =>
      apply(state, {
        type: "MovePiece",
        from: { face: 3, index: 60 },
        to: { face: 3, index: 61 },
      }),
    ).toThrow(/No piece on the source/);

    const twistCommands = legalCommands({ ...state, phase: "twist" });
    expect(twistCommands).toContainEqual({ type: "TwistVertex", vertex: 0, direction: 1 });
    expect(twistCommands).toContainEqual({ type: "TwistVertex", vertex: 3, direction: -1 });
  });

  it("runs buy, capture, twist, and turn-limit endings", () => {
    const topology = DEFAULT_TOPOLOGY;
    const from = { face: 0, index: 10 };
    const neighbor = neighborCells(topology, from)[0];
    const captureTarget = { face: neighbor.face, index: neighbor.index };

    let state = createGame();
    const whitePawn = {
      id: "white-capture",
      owner: "white" as const,
      kind: "pawn" as const,
      cell: from,
    };
    const blackPawn = {
      id: "black-victim",
      owner: "black" as const,
      kind: "pawn" as const,
      cell: captureTarget,
    };
    state = {
      ...state,
      current: "white",
      pieces: [whitePawn, blackPawn],
    };
    expect(isLegalMove(state, from, captureTarget)).toBe(true);
    state = apply(state, { type: "MovePiece", from, to: captureTarget });
    expect(state.players.white.captures).toBe(1);

    state = {
      ...state,
      phase: "buy",
      pendingBuy: captureTarget,
      current: "white",
      players: {
        ...state.players,
        white: { ...state.players.white, cash: TUNING.buyPrice + 10 },
      },
    };
    expect(legalCommands(state).some((command) => command.type === "BuyCell")).toBe(true);
    state = apply(state, { type: "BuyCell", cell: captureTarget });
    expect(state.phase).toBe("twist");
    state = apply(state, { type: "TwistVertex", vertex: 0, direction: 1 });
    expect(state.current).toBe("black");

    const limitState = {
      ...createGame(),
      ply: TUNING.turnLimit - 1,
      phase: "twist" as const,
    };
    const finished = apply(limitState, { type: "SkipTwist" });
    expect(finished.phase).toBe("ended");
    expect(finished.winner).not.toBeNull();
  });

  it("omits buy when the player cannot afford the cell", () => {
    const pending = { face: 2, index: 3 };
    const state = {
      ...createGame(),
      phase: "buy" as const,
      pendingBuy: pending,
      players: {
        ...createGame().players,
        white: { ...createGame().players.white, cash: 0 },
      },
    };
    expect(legalCommands(state)).toEqual([{ type: "SkipBuy" }]);
    expect(() =>
      apply(
        { ...state, pendingBuy: pending },
        { type: "BuyCell", cell: { face: 0, index: 0 } },
      ),
    ).toThrow(/not available/);
  });
});
