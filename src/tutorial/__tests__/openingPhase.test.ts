import { describe, expect, it } from "vitest";
import { apply, legalCommands } from "../../../engine/src/pipeline/turn.ts";
import { createGame } from "../../../engine/src/state/createGame.ts";
import { isTutorialBuyCommand, tutorialPawnFrom, tutorialPawnTo } from "../opening.ts";

describe("tutorial opening phase", () => {
  it("enters buy after the guided pawn move", () => {
    let state = createGame();
    const from = tutorialPawnFrom(state);
    const to = tutorialPawnTo(state);
    state = apply(state, { type: "MovePiece", from, to });
    expect(state.phase).toBe("buy");
    const buyCommands = legalCommands(state).filter((command) => isTutorialBuyCommand(command));
    expect(buyCommands.length).toBeGreaterThan(0);
  });
});