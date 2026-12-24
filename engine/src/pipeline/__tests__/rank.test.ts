import { describe, expect, it } from "vitest";
import { createGame } from "../../state/createGame.ts";
import { rankGame, signalsFromGame } from "../rank.ts";

describe("rank pipeline", () => {
  it("maps game affect into rank signals", () => {
    const state = createGame();
    const white = signalsFromGame(state, "white");
    expect(white.id).toBe("white");
    expect(white.lifeScore).toBe(state.scores.white);
    expect(white.love).toBe(state.players.white.affect.love);

    const cards = rankGame(state);
    expect(cards).toHaveLength(2);
    expect(cards[0].id).toBeDefined();
  });
});