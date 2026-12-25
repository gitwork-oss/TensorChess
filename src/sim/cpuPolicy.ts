import { ContestPolicy, type ContestPolicyOptions } from "./contestPolicy.ts";
import type { CommandPolicy } from "./policy.ts";

export type CpuDifficulty = "easy" | "medium" | "hard" | "hardPlus";

const CPU_DIFFICULTIES: ReadonlySet<CpuDifficulty> = new Set([
  "easy",
  "medium",
  "hard",
  "hardPlus",
]);

/** Keeps deep search under roughly one second on typical devices. */
export const CPU_HARD_SEARCH_NODES = 2_000;
export const CPU_HARD_PLUS_SEARCH_NODES = 3_500;
export const CPU_HARD_SEARCH_MS = 1_200;
export const CPU_HARD_PLUS_SEARCH_MS = 2_500;

const POLICY_BY_DIFFICULTY: Record<CpuDifficulty, ContestPolicyOptions> = {
  easy: { searchPlies: 0, noise: 2, blunderRate: 0.15 },
  medium: { searchPlies: 1, noise: 0.01, blunderRate: 0 },
  hard: {
    searchPlies: 3,
    noise: 0,
    blunderRate: 0,
    maxSearchNodes: CPU_HARD_SEARCH_NODES,
    maxSearchMs: CPU_HARD_SEARCH_MS,
  },
  hardPlus: {
    searchPlies: 5,
    noise: 0,
    blunderRate: 0,
    maxSearchNodes: CPU_HARD_PLUS_SEARCH_NODES,
    maxSearchMs: CPU_HARD_PLUS_SEARCH_MS,
  },
};

export function assertCpuDifficulty(value: unknown): CpuDifficulty {
  if (typeof value !== "string" || !CPU_DIFFICULTIES.has(value as CpuDifficulty)) {
    throw new Error(`unknown CPU difficulty: ${String(value)}`);
  }
  return value as CpuDifficulty;
}

export function cpuDifficultyOrDefault(value: unknown): CpuDifficulty {
  if (value === undefined) {
    return "medium";
  }
  return assertCpuDifficulty(value);
}

export function cpuPolicyForDifficulty(
  level: CpuDifficulty,
  random: () => number = Math.random,
): CommandPolicy {
  const options = POLICY_BY_DIFFICULTY[level];
  return new ContestPolicy(random, options);
}