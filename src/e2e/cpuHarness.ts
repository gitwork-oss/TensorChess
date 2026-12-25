import { legalCommands, legalMovesFor } from "../../engine/src/index.ts";
import type { LocalMatchSession } from "../match/session.ts";
import type { LocalMatch } from "../match/types.ts";
import { CPU_HARD_PLUS_SEARCH_MS } from "../sim/cpuPolicy.ts";
import { cpuPolicyForDifficulty, type CpuDifficulty } from "../sim/cpuPolicy.ts";
import {
  CPU_POLL_MS,
  CPU_THINK_MS,
  MOVE_TRAVEL_MS,
  PlayPresenter,
} from "../playPresentation.ts";
import { SimulationRunner } from "../sim/runner.ts";

export async function finishOlympianChessTurn(session: LocalMatchSession): Promise<void> {
  const match = session.snapshot().match;
  if (!match) {
    throw new Error("missing match");
  }
  const pawn = match.state.pieces.find(
    (piece) => piece.owner === "white" && piece.kind === "pawn",
  );
  if (!pawn) {
    throw new Error("missing white pawn");
  }
  const moves = legalMovesFor(match.state, pawn);
  const to = moves[0];
  if (!to) {
    throw new Error("missing pawn move");
  }
  await session.dispatch({ type: "MovePiece", from: pawn.cell, to });
  if (session.snapshot().match?.state.phase === "buy") {
    await session.dispatch({ type: "SkipBuy" });
  }
  await session.dispatch({ type: "SkipTwist" });
}

export type CpuPresentationSync = {
  presenter: PlayPresenter;
  presentedHistory: number;
  presentedState: LocalMatch["state"] | null;
};

export function syncCpuPresentationFromSnapshot(
  sync: CpuPresentationSync,
  match: LocalMatch,
  now: number,
  reducedMotion: boolean,
): void {
  if (sync.presentedState && match.history.length === sync.presentedHistory + 1) {
    const command = match.history[match.history.length - 1];
    if (!command) {
      throw new Error("VS CPU history is missing the latest command");
    }
    sync.presenter.start(sync.presentedState, match.state, command, now, reducedMotion);
  } else if (match.history.length !== sync.presentedHistory) {
    sync.presenter.clear();
  }
  sync.presentedHistory = match.history.length;
  sync.presentedState = match.state;
}

export function createCpuPresentationSync(session: LocalMatchSession): CpuPresentationSync {
  return {
    presenter: new PlayPresenter(),
    presentedHistory: 0,
    presentedState: session.snapshot().match?.state ?? null,
  };
}

export function wireCpuPresentation(
  session: LocalMatchSession,
  sync: CpuPresentationSync,
  clock: () => number,
): void {
  session.subscribe((snap) => {
    const match = snap.match;
    if (!match || match.mode !== "cpu") {
      return;
    }
    syncCpuPresentationFromSnapshot(sync, match, clock(), false);
  });
}

export function createVsCpuRunner(
  session: LocalMatchSession,
  level: CpuDifficulty,
  sync: CpuPresentationSync,
  options: {
    cpuThinkMs?: number;
    pollMs?: number;
    onAutomationFault?: (message: string) => void;
  } = {},
): SimulationRunner {
  return new SimulationRunner(session, cpuPolicyForDifficulty(level, () => 0), 450, {
    isPresentationIdle: () => !sync.presenter.busy,
    cpuThinkMs: options.cpuThinkMs ?? CPU_THINK_MS,
    pollMs: options.pollMs ?? CPU_POLL_MS,
    onAutomationFault: options.onAutomationFault,
  });
}

export async function advanceUntilCpuHistoryGrows(
  sync: CpuPresentationSync,
  session: LocalMatchSession,
  clock: { current: number },
  olympianCommandsBefore: number,
  humanTurnMoves: number,
  advanceTimers: (ms: number) => Promise<void>,
): Promise<void> {
  const deadline =
    clock.current + CPU_THINK_MS + MOVE_TRAVEL_MS + CPU_HARD_PLUS_SEARCH_MS + 8_000;
  while (clock.current < deadline) {
    sync.presenter.sample(clock.current);
    await advanceTimers(CPU_POLL_MS);
    clock.current += CPU_POLL_MS;
    const match = session.snapshot().match;
    if (!match) {
      throw new Error("missing match");
    }
    if (match.history.length > olympianCommandsBefore + humanTurnMoves) {
      return;
    }
  }
  throw new Error("CPU did not play within the e2e deadline");
}

export async function assertHardPlusSearchCompletes(session: LocalMatchSession): Promise<void> {
  await finishOlympianChessTurn(session);
  const state = session.snapshot().match?.state;
  if (!state) {
    throw new Error("missing state");
  }
  const started = performance.now();
  const policy = cpuPolicyForDifficulty("hardPlus", () => 0);
  const commands = legalCommands(state);
  policy.choose(state, commands);
  const elapsed = performance.now() - started;
  if (elapsed >= 6_000) {
    throw new Error(`Hard+ search took ${elapsed}ms`);
  }
}

export const CPU_DIFFICULTY_LEVELS: CpuDifficulty[] = ["easy", "medium", "hard", "hardPlus"];