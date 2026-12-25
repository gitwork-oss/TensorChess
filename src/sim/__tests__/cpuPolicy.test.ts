import { describe, expect, it } from "vitest";
import {
  assertCpuDifficulty,
  cpuDifficultyOrDefault,
  cpuPolicyForDifficulty,
} from "../cpuPolicy.ts";
import { ContestPolicy } from "../contestPolicy.ts";

describe("cpuPolicyForDifficulty", () => {
  it("builds a policy for every difficulty", () => {
    for (const level of ["easy", "medium", "hard", "hardPlus"] as const) {
      const policy = cpuPolicyForDifficulty(level, () => 0);
      expect(policy).toBeInstanceOf(ContestPolicy);
    }
  });

  it("defaults missing difficulty to medium", () => {
    expect(cpuDifficultyOrDefault(undefined)).toBe("medium");
  });

  it("rejects unknown difficulty values", () => {
    expect(() => assertCpuDifficulty("insane")).toThrow(/unknown CPU difficulty/);
  });
});