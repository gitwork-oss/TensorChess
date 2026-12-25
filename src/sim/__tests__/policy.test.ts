import { describe, expect, it } from "vitest";
import {
  apply,
  createGame,
  legalCommands,
  legalMovesFor,
} from "../../../engine/src/index.ts";
import { ContestPolicy, contestScore } from "../contestPolicy.ts";
import { GodFavorPolicy, GreedyScorePolicy, godFavorScore } from "../policy.ts";

function playUntilFaceChoice(face: number) {
  let state = createGame();
  const policy = new GreedyScorePolicy(() => 0);
  for (let step = 0; step < 80; step += 1) {
    if (state.phase === "ended") {
      break;
    }
    const commands = legalCommands(state);
    if (state.phase === "chess") {
      const preferredMove = commands.find(
        (command) => command.type === "MovePiece" && command.to.face === face,
      );
      const otherMove = commands.find(
        (command) => command.type === "MovePiece" && command.to.face !== face,
      );
      if (preferredMove && otherMove) {
        return { state, commands, preferredMove, otherMove };
      }
    }
    state = apply(state, policy.choose(state, commands));
  }
  throw new Error(`could not reach a chess choice onto face ${face} and another face`);
}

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

describe("GodFavorPolicy", () => {
  it("scores a landing on the preferred face above a landing elsewhere", () => {
    const { state, preferredMove, otherMove } = playUntilFaceChoice(2);
    expect(godFavorScore(state, preferredMove, 2)).toBeGreaterThan(
      godFavorScore(state, otherMove, 2),
    );
  });

  it("chooses the preferred-face landing when the RNG is fixed", () => {
    const { state, commands, preferredMove } = playUntilFaceChoice(2);
    const choice = new GodFavorPolicy(2, () => 0).choose(state, commands);
    expect(choice.type).toBe("MovePiece");
    if (choice.type !== "MovePiece" || preferredMove.type !== "MovePiece") {
      throw new Error("expected chess moves");
    }
    expect(choice.to.face).toBe(2);
    expect(commands).toContainEqual(choice);
  });

  it("rejects an unknown preferred face", () => {
    expect(() => new GodFavorPolicy(4)).toThrow(/unknown tetrahedron face/);
  });
});

describe("ContestPolicy", () => {
  it("chooses a legal opening command", () => {
    const state = createGame();
    const commands = legalCommands(state);
    const choice = new ContestPolicy(() => 0, { searchPlies: 1, noise: 0.01, blunderRate: 0 }).choose(
      state,
      commands,
    );
    expect(commands).toContainEqual(choice);
    expect(() => apply(state, choice)).not.toThrow();
  });

  it("scores a LIFE lead above an even material position", () => {
    const even = createGame();
    const ahead = structuredClone(even);
    ahead.scores.white += 2;
    expect(contestScore(ahead, "white")).toBeGreaterThan(contestScore(even, "white"));
  });

  it("takes an available hanging capture", () => {
    const state = createGame();
    const pawn = state.pieces.find((piece) => piece.owner === "white" && piece.kind === "pawn");
    if (!pawn) {
      throw new Error("missing white pawn");
    }
    const dest = legalMovesFor(state, pawn)[0];
    if (!dest) {
      throw new Error("missing pawn landing");
    }
    const victim = state.pieces.find((piece) => piece.owner === "black" && piece.kind === "pawn");
    if (!victim) {
      throw new Error("missing black pawn");
    }
    victim.cell = dest;
    const commands = legalCommands(state);
    const choice = new ContestPolicy(() => 0, { searchPlies: 1, noise: 0.01, blunderRate: 0 }).choose(
      state,
      commands,
    );
    expect(choice.type).toBe("MovePiece");
    if (choice.type !== "MovePiece") {
      throw new Error("expected a capture");
    }
    const taken = state.pieces.find(
      (piece) => piece.cell.face === choice.to.face && piece.cell.index === choice.to.index,
    );
    expect(taken?.owner).toBe("black");
  });
});
