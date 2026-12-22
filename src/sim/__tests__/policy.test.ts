import { describe, expect, it } from "vitest";
import { apply, createGame, legalCommands } from "../../../engine/src/index.ts";
import { GreedyScorePolicy } from "../policy.ts";

describe("GreedyScorePolicy", () => {
  it("chooses a legal opening command", () => {
    const state = createGame();
    const commands = legalCommands(state);
    const choice = new GreedyScorePolicy(() => 0).choose(state, commands);
    expect(commands).toContainEqual(choice);
    expect(() => apply(state, choice)).not.toThrow();
  });

  it("can play a sequence of legal simulation commands", () => {
    const policy = new GreedyScorePolicy(() => 0);
    let state = createGame();
    for (let step = 0; step < 12; step += 1) {
      const commands = legalCommands(state);
      expect(commands.length).toBeGreaterThan(0);
      const choice = policy.choose(state, commands);
      state = apply(state, choice);
    }
    expect(state.ply).toBeGreaterThan(0);
  });
});
