import { describe, expect, it } from "vitest";
import { TUNING } from "../../../config/tuning.ts";
import { createGame } from "../../../state/createGame.ts";
import { buyCell, canBuy, collectRent, opponentRentTarget, rentFor } from "../economy.ts";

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

  it("rejects invalid buys and flags opponent rent targets", () => {
    let state = createGame();
    const cell = { face: 1, index: 4 };
    expect(() =>
      buyCell({ ...state, ownership: { ...state.ownership, "1:4": "black" } }, cell),
    ).toThrow(/cannot be bought/);
    expect(canBuy({ ...state, players: { ...state.players, white: { ...state.players.white, cash: 0 } } }, cell))
      .toBe(false);

    const owned = buyCell(state, cell);
    state = owned;
    expect(rentFor(owned, "white", cell)).toBe(TUNING.rentBase + 1);
    const visiting = { ...owned, current: "black" as const };
    expect(opponentRentTarget(visiting, cell)).toBe(true);
    expect(collectRent(visiting, cell).players.black.cash).toBeLessThan(visiting.players.black.cash);

    const broke = {
      ...visiting,
      players: {
        ...visiting.players,
        black: { ...visiting.players.black, cash: 1 },
      },
    };
    const forced = collectRent(broke, cell);
    expect(forced.players.black.bankrupt).toBe(true);
    expect(forced.events.some((event) => event.kind === "bankrupt")).toBe(true);
  });
});
