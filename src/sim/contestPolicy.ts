import {
  apply,
  legalCommands,
  opponentOf,
  type Command,
  type GameState,
  type PieceKind,
  type PlayerId,
} from "../../engine/src/index.ts";
import type { CommandPolicy } from "./policy.ts";

const PIECE_VALUE: Record<PieceKind, number> = {
  king: 20,
  queen: 9,
  rook: 5,
  bishop: 3.2,
  knight: 3,
  pawn: 1,
};

function material(state: GameState, player: PlayerId): number {
  return state.pieces
    .filter((piece) => piece.owner === player)
    .reduce((sum, piece) => sum + PIECE_VALUE[piece.kind], 0);
}

function temples(state: GameState, player: PlayerId): number {
  return Object.values(state.ownership).filter((owner) => owner === player).length;
}

export function contestScore(state: GameState, me: PlayerId): number {
  const opponent = opponentOf(me);
  if (state.phase === "ended") {
    if (state.winner === me) {
      return 1000;
    }
    if (state.winner === opponent) {
      return -1000;
    }
    return 0;
  }
  const life = state.scores[me] - state.scores[opponent];
  const pieces = material(state, me) - material(state, opponent);
  const captures = state.players[me].captures - state.players[opponent].captures;
  const owned = temples(state, me) - temples(state, opponent);
  return life * 3 + pieces * 2.2 + captures * 0.8 + owned * 1.1;
}

function replyScore(state: GameState, me: PlayerId): number {
  if (state.phase === "ended") {
    return contestScore(state, me);
  }
  const commands = legalCommands(state);
  if (commands.length === 0) {
    throw new Error("No legal command to evaluate");
  }
  const maximizing = state.current === me;
  let best = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  for (const command of commands) {
    const score = contestScore(apply(state, command), me);
    if (maximizing ? score > best : score < best) {
      best = score;
    }
  }
  return best;
}

export class ContestPolicy implements CommandPolicy {
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  choose(state: GameState, commands: Command[]): Command {
    if (commands.length === 0) {
      throw new Error("No legal command to simulate");
    }
    const me = state.current;
    let best = commands[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const command of commands) {
      const score = replyScore(apply(state, command), me) + this.random() * 0.01;
      if (score > bestScore) {
        best = command;
        bestScore = score;
      }
    }
    if (!best) {
      throw new Error("No legal command to simulate");
    }
    return best;
  }
}
