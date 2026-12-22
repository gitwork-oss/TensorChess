import { describe, expect, it } from "vitest";
import { TUNING } from "../../../config/tuning.ts";
import { createGame } from "../../../state/createGame.ts";
import { buyCell, canBuy, collectRent } from "../economy.ts";

describe("monopoly economy", () => {
  it("buys an unowned cell and charges rent to the opponent", () => {
    let state = createGame();
    const cell = { face: 2, index: 0 };
    expect(canBuy(state, cell)).toBe(true);

    state = buyCell(state, cell);
    expect(state.ownership["2:0"]).toBe("white");
    expect(state.players.white.cash).toBe(TUNING.startingCash - TUNING.buyPrice);

    state = { ...state, current: "black" };
    const before = state.players.black.cash;
    state = collectRent(state, cell);
    expect(state.players.black.cash).toBeLessThan(before);
    expect(state.players.black.rentPaid).toBeGreaterThan(0);
  });
});
