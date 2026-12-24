import { describe, expect, it } from "vitest";
import { OMEGABETS, omegabetAt } from "../catalog.ts";
import { omegaFromPower, rankPlayer, rankPlayers } from "../rankPlayer.ts";
import type { RankSignals } from "../types.ts";

function signals(id: string, lifeScore: number): RankSignals {
  return {
    id,
    lifeScore,
    love: 80,
    hate: 8,
    loyalty: 75,
    jealousy: 10,
    respect: 70,
    fear: 10,
  };
}

describe("Omegabet catalog", () => {
  it("runs from Infyn to Omne, with Omne as the largest rank", () => {
    expect(OMEGABETS).toHaveLength(52);
    expect(omegabetAt(1).name).toBe("Infyn");
    expect(omegabetAt(52).name).toBe("Omne");
    expect(omegabetAt(52).index).toBeGreaterThan(omegabetAt(1).index);
  });

  it("rejects unknown Omegabet indices", () => {
    expect(() => omegabetAt(0)).toThrow(/Unknown Omegabet/);
    expect(() => omegabetAt(99)).toThrow(/Unknown Omegabet/);
  });
});

describe("player ranking", () => {
  it("maps stronger power to a larger Omegabet", () => {
    expect(omegaFromPower(20)).toBe(1);
    expect(omegaFromPower(80)).toBe(52);
    expect(rankPlayer(signals("ace", 80)).omega).toBeGreaterThan(
      rankPlayer(signals("novice", 20)).omega,
    );
  });

  it("orders players so the highest place holds the largest Omegabet", () => {
    const ranked = rankPlayers([signals("low", 24), signals("high", 72)]);
    expect(ranked[0]?.id).toBe("high");
    expect(ranked[0]?.place).toBe(1);
    expect(ranked[0]?.omega).toBeGreaterThan(ranked[1]?.omega ?? 0);
  });

  it("breaks ties on equal omega by higher power", () => {
    const ranked = rankPlayers([
      signals("left", 50),
      { ...signals("right", 50), respect: 90 },
    ]);
    expect(ranked[0]?.id).toBe("right");
    expect(ranked[0]?.place).toBe(1);
    expect(ranked[1]?.place).toBe(2);
  });

  it("keeps stable order when omega and power match", () => {
    const ranked = rankPlayers([signals("first", 40), signals("second", 40)]);
    expect(ranked).toHaveLength(2);
    expect(ranked[0]?.place).toBe(1);
    expect(ranked[1]?.place).toBe(2);
  });
});
