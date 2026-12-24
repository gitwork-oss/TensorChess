import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { parseGameState } from "../gameState.ts";

function base() {
  return createGame();
}

describe("parseGameState", () => {
  it("accepts a real engine game", () => {
    const state = base();
    expect(parseGameState(state)).toEqual(state);
  });

  it("rejects non-objects and missing top-level fields", () => {
    expect(() => parseGameState(null)).toThrow(/state must be an object/);
    expect(() =>
      parseGameState({
        current: "white",
        phase: "chess",
      }),
    ).toThrow(/state\.turn/);
  });

  it("rejects invalid turn, ply, current, and phase", () => {
    const state = base();
    expect(() => parseGameState({ ...state, turn: -1 })).toThrow(/state\.turn/);
    expect(() => parseGameState({ ...state, ply: 1.5 })).toThrow(/state\.ply/);
    expect(() => parseGameState({ ...state, current: "red" })).toThrow(/state\.current/);
    expect(() => parseGameState({ ...state, phase: "pause" })).toThrow(/state\.phase is invalid/);
  });

  it("rejects invalid pieces array", () => {
    const state = base();
    expect(() => parseGameState({ ...state, pieces: {} })).toThrow(/state\.pieces must be an array/);
    const tooMany = Array.from({ length: 65 }, (_, index) => ({
      ...state.pieces[0],
      id: `p${index}`,
    }));
    expect(() => parseGameState({ ...state, pieces: tooMany })).toThrow(/too many entries/);
  });

  it("rejects invalid piece entries", () => {
    const state = base();
    expect(() =>
      parseGameState({
        ...state,
        pieces: [null],
      }),
    ).toThrow(/state\.pieces\[0\] must be an object/);
    expect(() =>
      parseGameState({
        ...state,
        pieces: [{ ...state.pieces[0], kind: "dragon" }],
      }),
    ).toThrow(/kind is invalid/);
    expect(() =>
      parseGameState({
        ...state,
        pieces: [{ ...state.pieces[0], kind: 42 }],
      }),
    ).toThrow(/\.kind must be a string/);
    expect(() =>
      parseGameState({
        ...state,
        pieces: [{ ...state.pieces[0], id: "" }],
      }),
    ).toThrow(/\.id must not be empty/);
    expect(() =>
      parseGameState({
        ...state,
        pieces: [{ ...state.pieces[0], id: "x".repeat(65) }],
      }),
    ).toThrow(/\.id is too long/);
    expect(() =>
      parseGameState({
        ...state,
        pieces: [{ ...state.pieces[0], owner: "green" }],
      }),
    ).toThrow(/\.owner must be white or black/);
    expect(() =>
      parseGameState({
        ...state,
        pieces: [{ ...state.pieces[0], cell: null }],
      }),
    ).toThrow(/\.cell must be a cell/);
  });

  it("rejects invalid ownership", () => {
    const state = base();
    expect(() => parseGameState({ ...state, ownership: null })).toThrow(
      /state\.ownership must be an object/,
    );
    const manyKeys: Record<string, null> = {};
    for (let index = 0; index < 513; index += 1) {
      manyKeys[`k${index}`] = null;
    }
    expect(() => parseGameState({ ...state, ownership: manyKeys })).toThrow(/too many keys/);
    expect(() =>
      parseGameState({ ...state, ownership: { "": null } }),
    ).toThrow(/ownership key is invalid/);
    expect(() =>
      parseGameState({ ...state, ownership: { face0: "purple" } }),
    ).toThrow(/state\.ownership\.face0/);
    expect(parseGameState({ ...state, ownership: { face0: null } }).ownership.face0).toBeNull();
  });

  it("rejects invalid players", () => {
    const state = base();
    expect(() => parseGameState({ ...state, players: null })).toThrow(
      /state\.players must be an object/,
    );
    expect(() =>
      parseGameState({
        ...state,
        players: { ...state.players, white: { ...state.players.white, id: "black" } },
      }),
    ).toThrow(/state\.players\.white\.id must be white/);
    expect(() =>
      parseGameState({
        ...state,
        players: { ...state.players, white: null },
      }),
    ).toThrow(/state\.players\.white must be an object/);
    expect(() =>
      parseGameState({
        ...state,
        players: { ...state.players, white: { ...state.players.white, bankrupt: "no" } },
      }),
    ).toThrow(/bankrupt must be a boolean/);
    expect(() =>
      parseGameState({
        ...state,
        players: {
          ...state.players,
          white: { ...state.players.white, affect: "bad" },
        },
      }),
    ).toThrow(/state\.players\.white\.affect must be an object/);
    expect(() =>
      parseGameState({
        ...state,
        players: {
          ...state.players,
          white: {
            ...state.players.white,
            affect: { ...state.players.white.affect, love: NaN },
          },
        },
      }),
    ).toThrow(/affect\.love/);
    expect(() =>
      parseGameState({
        ...state,
        players: { ...state.players, white: { ...state.players.white, captures: -1 } },
      }),
    ).toThrow(/captures must be a non-negative integer/);
  });

  it("rejects invalid events", () => {
    const state = base();
    expect(() => parseGameState({ ...state, events: {} })).toThrow(/state\.events must be an array/);
    const manyEvents = Array.from({ length: 2001 }, (_, index) => ({
      t: index,
      kind: "k",
      value: 0,
      player: "white" as const,
    }));
    expect(() => parseGameState({ ...state, events: manyEvents })).toThrow(/too many entries/);
    expect(() =>
      parseGameState({
        ...state,
        events: [null],
      }),
    ).toThrow(/state\.events\[0\] must be an object/);
    expect(() =>
      parseGameState({
        ...state,
        events: [{ t: "x", kind: "k", value: 0, player: "white" }],
      }),
    ).toThrow(/state\.events\[0\]\.t/);
    expect(() =>
      parseGameState({
        ...state,
        events: [{ t: 0, kind: "", value: 0, player: "white" }],
      }),
    ).toThrow(/kind must not be empty/);
  });

  it("parses lastMove, pendingBuy, winner, and scores", () => {
    const state = base();
    expect(parseGameState({ ...state, lastMove: null }).lastMove).toBeNull();
    const lastMove = {
      from: { face: 0, index: 1 },
      to: { face: 0, index: 2 },
    };
    expect(parseGameState({ ...state, lastMove }).lastMove).toEqual(lastMove);
    expect(() => parseGameState({ ...state, lastMove: "bad" })).toThrow(
      /state\.lastMove must be null or an object/,
    );
    expect(parseGameState({ ...state, pendingBuy: null }).pendingBuy).toBeNull();
    expect(parseGameState({ ...state, pendingBuy: { face: 1, index: 3 } }).pendingBuy).toEqual({
      face: 1,
      index: 3,
    });
    expect(parseGameState({ ...state, winner: null }).winner).toBeNull();
    expect(parseGameState({ ...state, winner: "draw" }).winner).toBe("draw");
    expect(parseGameState({ ...state, winner: "white" }).winner).toBe("white");
    expect(() => parseGameState({ ...state, scores: null })).toThrow(/state\.scores must be an object/);
    expect(() => parseGameState({ ...state, scores: { white: 0, black: NaN } })).toThrow(
      /state\.scores\.black/,
    );
  });
});