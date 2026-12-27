import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/state/createGame.ts";
import { replayPlayerOpeningBeat, tutorialPawnFrom, tutorialPawnTo } from "../opening.ts";
import { tutorialEndVignette } from "../fixtures/endVignette.ts";

describe("tutorial script", () => {
  it("finds a stable white pawn opening move", () => {
    const state = createGame();
    const from = tutorialPawnFrom(state);
    const to = tutorialPawnTo(state);
    expect(from.face).toBe(0);
    const beat = replayPlayerOpeningBeat(state);
    expect(beat.move).toEqual({ type: "MovePiece", from, to });
    expect(beat.afterOpponent.current).toBe("white");
    expect(beat.afterOpponent.phase).toBe("chess");
  });

  it("exposes an ended vignette for the epilogue", () => {
    const vignette = tutorialEndVignette();
    expect(vignette.state.phase).toBe("ended");
    expect(vignette.state.winner).toBe("white");
    expect(vignette.state.scores.white).toBeGreaterThan(vignette.state.scores.black);
  });
});