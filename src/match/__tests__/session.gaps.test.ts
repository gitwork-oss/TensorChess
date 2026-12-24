import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import { LocalMatchSession } from "../session.ts";
import type { LocalMatch } from "../types.ts";

describe("LocalMatchSession gaps", () => {
  it("refreshes the lobby and resumes missing saves", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.refreshLobby();
    expect(session.snapshot().view).toBe("lobby");
    await expect(session.resume("missing")).rejects.toThrow(/not found/);
  });

  it("leaves play to the lobby and deletes saved oracle runs", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startSimulation();
    const id = session.snapshot().match?.id ?? "";
    await session.leaveToLobby();
    expect(session.snapshot().match).toBeNull();
    expect(session.snapshot().saved.some((entry) => entry.id === id)).toBe(true);

    await session.startSimulation();
    await session.deleteSaved(id);
    expect(session.snapshot().saved.some((entry) => entry.id === id)).toBe(false);

    await session.startSimulation();
    const active = session.snapshot().match?.id ?? "";
    await session.deleteSaved(active);
    expect(session.snapshot().match).toBeNull();
  });

  it("rejects dispatch when no match is active", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await expect(session.dispatch({ type: "SkipTwist" })).rejects.toThrow(/No active local/);
    await repo.save({
      id: "paused",
      mode: "simulation",
      seats: { white: "w", black: "b" },
      state: createGame(),
      history: [],
      createdAt: 1,
      updatedAt: 1,
    });
    await session.resume("paused");
    const off = session.subscribe(() => {});
    off();
    await expect(session.dispatch({ type: "SkipBuy" })).rejects.toThrow(/Buy phase|buy/i);
  });
});