import { describe, expect, it } from "vitest";
import { COPY, createGame } from "../../../engine/src/index.ts";
import { parseLocalMatch } from "../validateLocalMatch.ts";

describe("parseLocalMatch", () => {
  it("accepts a valid VS CPU save", () => {
    const state = createGame();
    const parsed = parseLocalMatch({
      id: "cpu-1",
      mode: "cpu",
      seats: { white: COPY.players.white, black: COPY.players.black },
      state,
      history: [],
      createdAt: 1,
      updatedAt: 2,
      humanSeat: "white",
      cpuDifficulty: "medium",
    });
    expect(parsed.mode).toBe("cpu");
    expect(parsed.state.ply).toBe(0);
  });

  it("rejects shallow game state", () => {
    expect(() =>
      parseLocalMatch({
        id: "bad",
        mode: "simulation",
        seats: { white: "w", black: "b" },
        state: { current: "white", phase: "chess" },
        history: [],
        createdAt: 1,
        updatedAt: 1,
      }),
    ).toThrow(/state\./);
  });
});