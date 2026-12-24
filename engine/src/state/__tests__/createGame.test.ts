import { describe, expect, it } from "vitest";
import { TUNING } from "../../config/tuning.ts";
import {
  applyPayday,
  cellOwnedBy,
  cloneState,
  createGame,
  ownedKeys,
  pieceAt,
} from "../createGame.ts";
import { buyCell } from "../../rules/monopoly/economy.ts";

describe("createGame", () => {
  it("starts with scored players and pieces", () => {
    const state = createGame();
    expect(state.pieces.length).toBe(32);
    expect(state.scores.white).toBeGreaterThan(0);
    expect(pieceAt(state, state.pieces[0].cell)?.id).toBe(state.pieces[0].id);
  });

  it("clones and tracks ownership helpers", () => {
    const state = createGame();
    const cell = { face: 1, index: 2 };
    const bought = buyCell({ ...state, current: "white" }, cell);
    expect(cellOwnedBy(bought, cell)).toBe("white");
    const trimmed = { ...bought, ownership: { ...bought.ownership } };
    delete trimmed.ownership["1:2"];
    expect(cellOwnedBy(trimmed, cell)).toBe(null);
    expect(ownedKeys(bought, "white")).toContain("1:2");

    const clone = cloneState(bought);
    expect(clone).not.toBe(bought);
    expect(clone.ownership["1:2"]).toBe("white");
  });

  it("pays income when the active player owns cells", () => {
    const state = createGame();
    const owned = { ...state.ownership, "0:0": "white" as const, "0:1": "white" as const };
    const paid = applyPayday({ ...state, ownership: owned });
    expect(paid.players.white.cash).toBe(state.players.white.cash + 2 * TUNING.paydayPerCell);
    expect(applyPayday(state)).toBe(state);
  });
});