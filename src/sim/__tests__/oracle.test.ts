import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { COPY } from "../../../engine/src/index.ts";
import {
  ORACLE_RECAST_CAP,
  oracleDecision,
  oracleFailOmen,
  oracleSeekingLabel,
} from "../oracle.ts";

describe("oracle decision", () => {
  it("stops when the preferred god has the greatest impact", () => {
    const game = createGame();
    expect(
      oracleDecision({ ...game, phase: "ended", winner: "white" }, [], 0, 0),
    ).toBe("won");
  });

  it("recasts when another god wins and recasts remain", () => {
    const game = createGame();
    expect(
      oracleDecision({ ...game, phase: "ended", winner: "white" }, [], 2, 0),
    ).toBe("recast");
  });

  it("fails after the recast cap", () => {
    const game = createGame();
    expect(
      oracleDecision(
        { ...game, phase: "ended", winner: "white" },
        [],
        2,
        ORACLE_RECAST_CAP,
      ),
    ).toBe("failed");
  });

  it("rejects a live match and an unknown face", () => {
    const game = createGame();
    expect(() => oracleDecision(game, [], 0, 0)).toThrow(/ended match/);
    expect(() => oracleDecision({ ...game, phase: "ended", winner: "draw" }, [], 9, 0)).toThrow(
      /unknown tetrahedron face/,
    );
  });
});

describe("oracle copy", () => {
  it("names the preferred god in seek and fail lines", () => {
    expect(oracleSeekingLabel(2)).toBe(`${COPY.simulation.seeking} Athena`);
    expect(oracleFailOmen(3)).toBe(`${COPY.simulation.fail} Zeus.`);
  });
});
