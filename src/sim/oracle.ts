import type { Command, GameState } from "../../engine/src/index.ts";
import { faceGod, godImpact } from "../olympus.ts";
import { t } from "../i18n/index.ts";

export const ORACLE_RECAST_CAP = 8;

export type OracleDecision = "won" | "recast" | "failed";

function assertPreferredFace(face: number): 0 | 1 | 2 | 3 {
  if (face === 0 || face === 1 || face === 2 || face === 3) {
    return face;
  }
  throw new Error(`unknown tetrahedron face: ${face}`);
}

export function oracleSeekingLabel(preferredFace: number): string {
  return `${t("copy.simulation.seeking")} ${faceGod(assertPreferredFace(preferredFace)).god}`;
}

export function oracleFailOmen(preferredFace: number): string {
  return t("omen.fail", {
    fail: t("copy.simulation.fail"),
    god: faceGod(assertPreferredFace(preferredFace)).god,
  });
}

export function oracleDecision(
  state: GameState,
  history: Command[],
  preferredFace: number,
  recastsUsed: number,
): OracleDecision {
  if (state.phase !== "ended") {
    throw new Error("oracle decision requires an ended match");
  }
  if (!Number.isInteger(recastsUsed) || recastsUsed < 0) {
    throw new Error("recast count must be a non-negative integer");
  }
  const face = assertPreferredFace(preferredFace);
  const winner = godImpact(state, history).winner.face;
  if (winner === face) {
    return "won";
  }
  if (recastsUsed >= ORACLE_RECAST_CAP) {
    return "failed";
  }
  return "recast";
}
