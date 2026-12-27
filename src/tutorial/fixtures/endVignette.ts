import { TUNING } from "../../../engine/src/config/tuning.ts";
import { createGame } from "../../../engine/src/state/createGame.ts";
import type { Command, GameState } from "../../../engine/src/types.ts";

export type TutorialEndVignette = {
  state: GameState;
  history: Command[];
};

export function tutorialEndVignette(): TutorialEndVignette {
  const opening = createGame();
  const state: GameState = {
    ...opening,
    ply: TUNING.turnLimit,
    turn: Math.ceil(TUNING.turnLimit / 2),
    phase: "ended",
    current: "black",
    winner: "white",
    scores: { white: 48, black: 35 },
    pendingBuy: null,
  };
  return { state, history: [] };
}