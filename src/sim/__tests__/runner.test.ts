import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import { LocalMatchSession } from "../../match/session.ts";
import type { LocalMatch } from "../../match/types.ts";
import { ContestPolicy } from "../contestPolicy.ts";
import { GreedyScorePolicy } from "../policy.ts";
import { SimulationRunner } from "../runner.ts";

describe("SimulationRunner", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  async function simulationSession() {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startSimulation();
    return session;
  }

  it("steps through simulation turns on a timer", async () => {
    vi.useFakeTimers();
    const session = await simulationSession();
    const runner = new SimulationRunner(session, new GreedyScorePolicy(), 20);
    runner.start();
    expect(runner.running).toBe(true);
    await vi.advanceTimersByTimeAsync(25);
    expect(session.snapshot().match?.history.length).toBeGreaterThan(0);
    runner.pause();
    expect(runner.isPaused).toBe(true);
    expect(runner.running).toBe(false);
    const history = session.snapshot().match?.history.length ?? 0;
    await vi.advanceTimersByTimeAsync(100);
    expect(session.snapshot().match?.history.length).toBe(history);
    runner.resume();
    await vi.advanceTimersByTimeAsync(25);
    expect(session.snapshot().match?.history.length).toBeGreaterThan(history);
    runner.stop();
    expect(runner.running).toBe(false);
  });

  it("stops when the match has ended", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startSimulation();
    const match = session.snapshot().match;
    if (!match) {
      throw new Error("missing match");
    }
    await repo.save({
      ...match,
      state: { ...createGame(), phase: "ended", winner: "draw" },
    });
    await session.resume(match.id);
    const runner = new SimulationRunner(session, new GreedyScorePolicy(), 10);
    runner.start();
    await vi.advanceTimersByTimeAsync(20);
    expect(runner.running).toBe(false);
  });

  it("allows policy swaps and ignores resume when inactive", () => {
    const session = new LocalMatchSession(new MemoryMatchRepository());
    const runner = new SimulationRunner(session, new GreedyScorePolicy());
    runner.setPolicy(new GreedyScorePolicy());
    runner.resume();
    expect(runner.running).toBe(false);
  });

  it("does not dispatch on the human turn in a VS CPU contest", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("white", "medium");
    const runner = new SimulationRunner(session, new ContestPolicy(() => 0), 20);
    runner.start();
    await vi.advanceTimersByTimeAsync(80);
    expect(session.snapshot().match?.history.length).toBe(0);
    expect(session.snapshot().match?.state.current).toBe("white");
    runner.stop();
  });

  it("plays the CPU seat when the human chose black", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("black", "medium");
    const runner = new SimulationRunner(session, new ContestPolicy(() => 0), 20);
    runner.start();
    await vi.advanceTimersByTimeAsync(25);
    expect(session.snapshot().match?.history.length).toBeGreaterThan(0);
    runner.stop();
  });

  it("waits while VS CPU presentation is busy", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("black", "medium");
    let idle = false;
    const runner = new SimulationRunner(session, new ContestPolicy(() => 0), 20, {
      isPresentationIdle: () => idle,
      cpuThinkMs: 20,
      pollMs: 10,
    });
    runner.start();
    await vi.advanceTimersByTimeAsync(40);
    expect(session.snapshot().match?.history.length).toBe(0);
    idle = true;
    await vi.advanceTimersByTimeAsync(25);
    expect(session.snapshot().match?.history.length).toBeGreaterThan(0);
    runner.stop();
  });

  it("uses the CPU think pause before a chess command", async () => {
    vi.useFakeTimers();
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("black", "medium");
    const runner = new SimulationRunner(session, new ContestPolicy(() => 0), 20, {
      cpuThinkMs: 80,
      pollMs: 10,
    });
    runner.start();
    await vi.advanceTimersByTimeAsync(40);
    expect(session.snapshot().match?.history.length).toBe(0);
    await vi.advanceTimersByTimeAsync(50);
    expect(session.snapshot().match?.history.length).toBeGreaterThan(0);
    runner.stop();
  });

  it("reports automation faults and can restart from a halted runner", async () => {
    vi.useFakeTimers();
    const session = await simulationSession();
    const faults: string[] = [];
    const runner = new SimulationRunner(session, new GreedyScorePolicy(), 20, {
      onAutomationFault: (message) => faults.push(message),
    });
    runner.start();
    await vi.advanceTimersByTimeAsync(25);
    expect(runner.running).toBe(true);
    runner.stop();
    expect(runner.isHalted()).toBe(true);
    runner.start();
    expect(runner.running).toBe(true);
    expect(faults).toEqual([]);
    runner.stop();
  });

  it("falls back when policy choose throws", async () => {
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
});
