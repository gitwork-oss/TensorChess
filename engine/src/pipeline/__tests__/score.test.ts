import { describe, expect, it } from "vitest";
import { createGame } from "../../state/createGame.ts";
import { layerName, pickWinner, refreshScores, scorePlayer } from "../score.ts";

describe("score pipeline", () => {
  it("scores players and refreshes totals", () => {
    const state = createGame();
    const breakdown = scorePlayer(state, "white");
    expect(breakdown.coherence).toHaveLength(4);
    const refreshed = refreshScores(state);
    expect(refreshed.scores.white).toBe(breakdown.total);
  });

  it("picks winners and names layers", () => {
    expect(pickWinner({ ...createGame(), scores: { white: 10, black: 5 } })).toBe("white");
    expect(pickWinner({ ...createGame(), scores: { white: 4, black: 9 } })).toBe("black");
    expect(pickWinner({ ...createGame(), scores: { white: 7, black: 7 } })).toBe("draw");
    expect(layerName(0)).toBe("instinct");
    expect(layerName(99)).toBe("face-99");
  });

  it("includes bankrupt conflict in scoring", () => {
    const state = createGame();
    const broke = {
      ...state,
      players: {
        ...state.players,
        white: { ...state.players.white, bankrupt: true, captures: 3, rentPaid: 20 },
      },
      ownership: { ...state.ownership, "0:0": "white" as const },
    };
    expect(scorePlayer(broke, "white").conflict).toBeGreaterThan(scorePlayer(state, "white").conflict);
  });
});