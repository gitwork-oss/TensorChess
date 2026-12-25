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

type SearchBudget = {
  nodesLeft: number;
  deadlineMs: number;
};

function budgetExhausted(budget: SearchBudget | undefined): boolean {
  if (!budget) {
    return false;
  }
  if (budget.nodesLeft <= 0) {
    return true;
  }
  if (typeof performance !== "undefined" && performance.now() >= budget.deadlineMs) {
    return true;
  }
  return false;
}

export function minimaxScore(
  state: GameState,
  me: PlayerId,
  depth: number,
  budget?: SearchBudget,
): number {
  if (budgetExhausted(budget)) {
    return contestScore(state, me);
  }
  if (budget) {
    budget.nodesLeft -= 1;
  }
  if (state.phase === "ended" || depth === 0) {
    return contestScore(state, me);
  }
  const commands = legalCommands(state);
  if (commands.length === 0) {
    throw new Error("No legal command to evaluate");
  }
  const maximizing = state.current === me;
  let best = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  for (const command of commands) {
    const score = minimaxScore(apply(state, command), me, depth - 1, budget);
    if (maximizing ? score > best : score < best) {
      best = score;
    }
  }
  return best;
}

function orderCommands(state: GameState, commands: Command[], me: PlayerId): Command[] {
  const ranked = commands.map((command) => ({
    command,
    score: contestScore(apply(state, command), me),
  }));
  ranked.sort((left, right) => right.score - left.score);
  return ranked.map((entry) => entry.command);
}

export type ContestPolicyOptions = {
  searchPlies: number;
  noise: number;
  blunderRate: number;
  maxSearchNodes?: number;
  maxSearchMs?: number;
};

const DEFAULT_OPTIONS: ContestPolicyOptions = {
  searchPlies: 1,
  noise: 0.01,
  blunderRate: 0,
};

export class ContestPolicy implements CommandPolicy {
  private readonly random: () => number;
  private readonly options: ContestPolicyOptions;

  constructor(random: () => number = Math.random, options: Partial<ContestPolicyOptions> = {}) {
    this.random = random;
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  choose(state: GameState, commands: Command[]): Command {
    if (commands.length === 0) {
      throw new Error("No legal command to simulate");
    }
    if (this.random() < this.options.blunderRate) {
      return commands[Math.floor(this.random() * commands.length)] ?? commands[0];
    }
    const me = state.current;
    const budget =
      this.options.maxSearchNodes !== undefined || this.options.maxSearchMs !== undefined
        ? {
            nodesLeft: this.options.maxSearchNodes ?? Number.POSITIVE_INFINITY,
            deadlineMs:
              (typeof performance !== "undefined" ? performance.now() : 0) +
              (this.options.maxSearchMs ?? Number.POSITIVE_INFINITY),
          }
        : undefined;
    const ordered =
      this.options.searchPlies > 1 ? orderCommands(state, commands, me) : commands;
    let best = ordered[0];
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const command of ordered) {
      const next = apply(state, command);
      const score = minimaxScore(next, me, this.options.searchPlies, budget);
      const noisy = score + this.random() * this.options.noise;
      if (noisy > bestScore) {
        best = command;
        bestScore = noisy;
      }
    }
    if (!best) {
      throw new Error("No legal command to simulate");
    }
    return best;
  }
}