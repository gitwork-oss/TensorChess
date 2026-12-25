import { afterEach, describe, expect, it, vi } from "vitest";
import { COPY, createGame } from "../../../engine/src/index.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import {
  CPU_DIFFICULTY_LEVELS,
  advanceUntilCpuHistoryGrows,
  assertHardPlusSearchCompletes,
  createCpuPresentationSync,
  createVsCpuRunner,
  finishOlympianChessTurn,
  wireCpuPresentation,
} from "../cpuHarness.ts";
import { LocalMatchSession } from "../../match/session.ts";
import type { LocalMatch } from "../../match/types.ts";
import { ContestPolicy } from "../../sim/contestPolicy.ts";
import { cpuPolicyForDifficulty } from "../../sim/cpuPolicy.ts";
import { SimulationRunner } from "../../sim/runner.ts";

/**
 * Regression gate for VS CPU: session, runner, presentation idle, difficulty policies,
 * persistence validation, and runner recovery. Run via `npm run test:e2e`.
 */
describe("VS CPU regression e2e", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  for (const level of CPU_DIFFICULTY_LEVELS) {
    it(`CPU plays at ${level} when the human is Hades`, async () => {
      vi.useFakeTimers();
      const repo = new MemoryMatchRepository<LocalMatch>();
      const session = new LocalMatchSession(repo);
      await session.startCpu("black", level);
      const runner = new SimulationRunner(session, cpuPolicyForDifficulty(level, () => 0), 20, {
        cpuThinkMs: 15,
        pollMs: 5,
      });
      runner.start();
      await vi.advanceTimersByTimeAsync(30);
      expect(session.snapshot().match?.history.length).toBeGreaterThan(0);
      runner.stop();
    });
  }

  it("dispatches Hades after Olympian with presentation busy (Hard+)", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("white", "hardPlus");
    const sync = createCpuPresentationSync(session);
    const clock = { current: 5_000 };
    wireCpuPresentation(session, sync, () => clock.current);
    const runner = createVsCpuRunner(session, "hardPlus", sync);
    runner.start();
    const olympianCommandsBefore = session.snapshot().match?.history.length ?? 0;
    await finishOlympianChessTurn(session);
    expect(session.snapshot().match?.state.current).toBe("black");
    const humanTurnMoves = (session.snapshot().match?.history.length ?? 0) - olympianCommandsBefore;
    await advanceUntilCpuHistoryGrows(
      sync,
      session,
      clock,
      olympianCommandsBefore,
      humanTurnMoves,
      async (ms) => {
        await vi.advanceTimersByTimeAsync(ms);
      },
    );
    runner.stop();
  }, 45_000);

  it("completes Hard+ search within the wall-clock budget", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("white", "hardPlus");
    await assertHardPlusSearchCompletes(session);
  });

  it("restarts the runner after a halt without automation faults", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("black", "medium");
    const faults: string[] = [];
    const runner = new SimulationRunner(session, new ContestPolicy(() => 0), 20, {
      cpuThinkMs: 10,
      pollMs: 5,
      onAutomationFault: (message) => faults.push(message),
    });
    runner.start();
    await vi.advanceTimersByTimeAsync(25);
    const before = session.snapshot().match?.history.length ?? 0;
    runner.stop();
    expect(runner.isHalted()).toBe(true);
    runner.start();
    await vi.advanceTimersByTimeAsync(25);
    expect(session.snapshot().match?.history.length).toBeGreaterThanOrEqual(before);
    expect(faults).toEqual([]);
  });

  it("falls back when policy.choose throws", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("black", "easy");
    const faults: string[] = [];
    const runner = new SimulationRunner(
      session,
      {
        choose: () => {
          throw new Error("policy failed");
        },
      },
      20,
      {
        cpuThinkMs: 10,
        pollMs: 5,
        onAutomationFault: (message) => faults.push(message),
      },
    );
    runner.start();
    await vi.advanceTimersByTimeAsync(30);
    expect(session.snapshot().match?.history.length).toBeGreaterThan(0);
    expect(faults).toEqual([]);
    runner.stop();
  });

  it("resumes a saved CPU match and persists difficulty", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("white", "hard");
    const id = session.snapshot().match?.id ?? "";
    await session.leaveToLobby();
    const resumed = new LocalMatchSession(repo);
    await resumed.resume(id);
    expect(resumed.snapshot().match?.cpuDifficulty).toBe("hard");
    expect(resumed.snapshot().match?.mode).toBe("cpu");
  });

  it("drops damaged saves during lobby refresh", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    await repo.save({
      id: "damaged-regression",
      mode: "cpu",
      seats: { white: "w", black: "b" },
      state: createGame(),
      history: "not-an-array",
      createdAt: 1,
      updatedAt: 1,
    } as unknown as LocalMatch);
    const session = new LocalMatchSession(repo);
    await session.refreshLobby();
    expect(session.snapshot().saved.some((entry) => entry.id === "damaged-regression")).toBe(false);
  });

  it("rejects resume of a corrupted save", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    await repo.save({
      id: "broken-regression",
      mode: "simulation",
      seats: { white: COPY.simulation.white, black: COPY.simulation.black },
      state: null,
      history: [],
      createdAt: 1,
      updatedAt: 1,
    } as unknown as LocalMatch);
    const session = new LocalMatchSession(repo);
    await expect(session.resume("broken-regression")).rejects.toThrow(COPY.lobby.saveInvalid);
  });
});