import { afterEach, describe, expect, it, vi } from "vitest";
import { legalMovesFor } from "../../../engine/src/index.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import { LocalMatchSession } from "../../match/session.ts";
import type { LocalMatch } from "../../match/types.ts";
import { CPU_POLL_MS, CPU_THINK_MS, MOVE_TRAVEL_MS, PlayPresenter } from "../../playPresentation.ts";
import { cpuPolicyForDifficulty } from "../cpuPolicy.ts";
import { SimulationRunner } from "../runner.ts";

async function finishOlympianChessTurn(session: LocalMatchSession): Promise<void> {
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

type CpuPresentationSync = {
  presenter: PlayPresenter;
  presentedHistory: number;
  presentedState: LocalMatch["state"] | null;
};

function syncCpuPresentationFromSnapshot(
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

describe("VS CPU hardPlus e2e", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("dispatches Hades after Olympian finishes a turn while presentation is busy", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("white", "hardPlus");

    const presenter = new PlayPresenter();
    const presentation: CpuPresentationSync = {
      presenter,
      presentedHistory: 0,
      presentedState: session.snapshot().match?.state ?? null,
    };
    let clock = 5_000;

    const runner = new SimulationRunner(
      session,
      cpuPolicyForDifficulty("hardPlus", () => 0),
      450,
      {
        isPresentationIdle: () => !presenter.busy,
        cpuThinkMs: CPU_THINK_MS,
        pollMs: CPU_POLL_MS,
      },
    );

    session.subscribe((snap) => {
      const match = snap.match;
      if (!match || match.mode !== "cpu") {
        return;
      }
      syncCpuPresentationFromSnapshot(presentation, match, clock, false);
    });

    runner.start();
    const olympianCommandsBefore = session.snapshot().match?.history.length ?? 0;
    await finishOlympianChessTurn(session);
    expect(session.snapshot().match?.state.current).toBe("black");

    const humanTurnMoves = (session.snapshot().match?.history.length ?? 0) - olympianCommandsBefore;
    expect(humanTurnMoves).toBeGreaterThan(0);

    const deadline = clock + CPU_THINK_MS + MOVE_TRAVEL_MS + 5_000;
    while (clock < deadline) {
      presenter.sample(clock);
      await vi.advanceTimersByTimeAsync(CPU_POLL_MS);
      clock += CPU_POLL_MS;
      const match = session.snapshot().match;
      if (!match) {
        throw new Error("missing match");
      }
      if (match.history.length > olympianCommandsBefore + humanTurnMoves) {
        break;
      }
    }

    const history = session.snapshot().match?.history.length ?? 0;
    expect(history).toBeGreaterThan(olympianCommandsBefore + humanTurnMoves);
    runner.stop();
  }, 30_000);

  it("completes a Hard+ CPU chess choice within a bounded search budget", () => {
    const started = performance.now();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    return session.startCpu("white", "hardPlus").then(async () => {
      await finishOlympianChessTurn(session);
      const state = session.snapshot().match?.state;
      if (!state) {
        throw new Error("missing state");
      }
      const policy = cpuPolicyForDifficulty("hardPlus", () => 0);
      const { legalCommands } = await import("../../../engine/src/index.ts");
      const commands = legalCommands(state);
      policy.choose(state, commands);
      expect(performance.now() - started).toBeLessThan(6_000);
    });
  });
});