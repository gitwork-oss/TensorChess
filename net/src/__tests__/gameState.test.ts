import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { parseGameState } from "../gameState.ts";

describe("parseGameState", () => {
  it("accepts a real engine game", () => {
    const state = createGame();
    expect(parseGameState(state)).toEqual(state);
  });

  it("rejects shallow state objects", () => {
    expect(() =>
      parseGameState({
        current: "white",
        phase: "chess",
      }),
    ).toThrow(/state\.turn/);
  });

  it("rejects invalid piece kinds", () => {
    const state = createGame();
    const broken = {
      ...state,
      pieces: [{ ...state.pieces[0], kind: "dragon" }],
    };
    expect(() => parseGameState(broken)).toThrow(/kind is invalid/);
  });
});