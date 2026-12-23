import {
  apply,
  pieceAt,
  type Command,
  type GameState,
} from "../../engine/src/index.ts";
import { GOD_IMPACT_WEIGHTS, templeCounts } from "../olympus.ts";

export interface CommandPolicy {
  choose(state: GameState, commands: Command[]): Command;
}

function commandScore(state: GameState, command: Command): number {
  const next = apply(state, command);
  const self = next.scores[state.current];
  const opponent = next.scores[state.current === "white" ? "black" : "white"];
  const occupant = command.type === "MovePiece" ? pieceAt(state, command.to) : null;
  const captureBonus = occupant && occupant.owner !== state.current ? 0.4 : 0;
  const buyBonus = command.type === "BuyCell" ? 0.25 : 0;
  return self - opponent + captureBonus + buyBonus;
}

function assertPreferredFace(face: number): 0 | 1 | 2 | 3 {
  if (face === 0 || face === 1 || face === 2 || face === 3) {
    return face;
  }
  throw new Error(`unknown tetrahedron face: ${face}`);
}

function facePresence(state: GameState, face: number): number {
  return state.pieces.filter((piece) => piece.cell.face === face).length;
}

function faceTemples(state: GameState, face: 0 | 1 | 2 | 3): number {
  return templeCounts(state.ownership, "white")[face] + templeCounts(state.ownership, "black")[face];
}

export function godFavorScore(state: GameState, command: Command, preferredFace: number): number {
  const face = assertPreferredFace(preferredFace);
  const next = apply(state, command);
  const occupant = command.type === "MovePiece" ? pieceAt(state, command.to) : null;
  const captured = Boolean(occupant && occupant.owner !== state.current);
  const landed = command.type === "MovePiece" && command.to.face === face ? 0.9 : 0;
  const capture = captured && command.type === "MovePiece" && command.to.face === face ? 1 : 0;
  const buy = command.type === "BuyCell" && command.cell.face === face ? 1 : 0;
  const impact =
    facePresence(next, face) * GOD_IMPACT_WEIGHTS.presence +
    faceTemples(next, face) * GOD_IMPACT_WEIGHTS.temple +
    capture * GOD_IMPACT_WEIGHTS.capture +
    buy * GOD_IMPACT_WEIGHTS.buy +
    landed;
  return commandScore(state, command) * 0.35 + impact;
}

function chooseBest(
  commands: Command[],
  scoreOf: (command: Command) => number,
  random: () => number,
): Command {
  if (commands.length === 0) {
    throw new Error("No legal command to simulate");
  }

  let best = commands[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const command of commands) {
    const score = scoreOf(command) + random() * 0.01;
    if (score > bestScore) {
      best = command;
      bestScore = score;
    }
  }
  return best;
}

export class GreedyScorePolicy implements CommandPolicy {
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  choose(state: GameState, commands: Command[]): Command {
    return chooseBest(commands, (command) => commandScore(state, command), this.random);
  }
}

export class GodFavorPolicy implements CommandPolicy {
  private readonly preferredFace: 0 | 1 | 2 | 3;
  private readonly random: () => number;

  constructor(preferredFace: number, random: () => number = Math.random) {
    this.preferredFace = assertPreferredFace(preferredFace);
    this.random = random;
  }

  choose(state: GameState, commands: Command[]): Command {
    return chooseBest(
      commands,
      (command) => godFavorScore(state, command, this.preferredFace),
      this.random,
    );
  }
}
