import { describe, expect, it } from "vitest";
import { COPY, createGame, legalMovesFor } from "../../../engine/src/index.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import { LocalMatchSession } from "../session.ts";
import type { LocalMatch } from "../types.ts";

async function finishWhiteTurn(session: LocalMatchSession): Promise<void> {
  const match = session.snapshot().match;
  if (!match) {
    throw new Error("missing match");
  }
  const pawn = match.state.pieces.find(
    (piece) => piece.owner === "white" && piece.kind === "pawn",
  );
  if (!pawn) {
    throw new Error("missing pawn");
  }
  const moves = legalMovesFor(match.state, pawn);
  await session.dispatch({ type: "MovePiece", from: pawn.cell, to: moves[0] });
  if (session.snapshot().match?.state.phase === "buy") {
    await session.dispatch({ type: "SkipBuy" });
  }
  await session.dispatch({ type: "SkipTwist" });
}

describe("LocalMatchSession", () => {
  it("runs a simulation turn without a handoff screen", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startSimulation();
    await finishWhiteTurn(session);
    expect(session.snapshot().match?.mode).toBe("simulation");
    expect(session.snapshot().view).toBe("play");
    expect(session.snapshot().match?.state.current).toBe("black");
  });

  it("stores the preferred god face on an oracle match", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startSimulation(2);
    expect(session.snapshot().match?.preferredFace).toBe(2);
    await finishWhiteTurn(session);
    expect(session.snapshot().view).toBe("play");
    const id = session.snapshot().match?.id ?? "";
    const resumed = new LocalMatchSession(repo);
    await resumed.resume(id);
    expect(resumed.snapshot().match?.preferredFace).toBe(2);
  });

  it("rejects an unknown preferred face", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await expect(session.startSimulation(8)).rejects.toThrow(/unknown tetrahedron face/);
  });

  it("resumes an older oracle save without a preferred face", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startSimulation();
    const saved = session.snapshot().match;
    if (!saved) {
      throw new Error("missing simulation match");
    }
    expect(saved.preferredFace).toBeUndefined();
    const resumed = new LocalMatchSession(repo);
    await resumed.resume(saved.id);
    expect(resumed.snapshot().match?.preferredFace).toBeUndefined();
    expect(resumed.snapshot().view).toBe("play");
  });

  it("refuses to resume a non-oracle contest", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await repo.save({
      id: "old-local",
      mode: "lan",
      seats: { white: "Ada", black: "Linus" },
      state: createGame(),
      history: [],
      createdAt: 1,
      updatedAt: 1,
    });
    await session.refreshLobby();
    expect(session.snapshot().saved).toHaveLength(0);
    await expect(session.resume("old-local")).rejects.toThrow(/not found/);
  });

  it("starts a tutorial without saving it to the lobby list", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startTutorial();
    expect(session.snapshot().match?.mode).toBe("tutorial");
    expect(session.snapshot().match?.humanSeat).toBe("white");
    await session.refreshLobby();
    expect(session.snapshot().saved.some((entry) => entry.mode === "tutorial")).toBe(false);
    await session.leaveToLobby();
    const listed = await repo.list();
    expect(listed.some((entry) => (entry as LocalMatch).mode === "tutorial")).toBe(false);
  });

  it("starts a VS CPU contest for either human seat", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const white = new LocalMatchSession(repo);
    await white.startCpu("white", "hard");
    expect(white.snapshot().match?.mode).toBe("cpu");
    expect(white.snapshot().match?.humanSeat).toBe("white");
    expect(white.snapshot().match?.cpuDifficulty).toBe("hard");
    expect(white.snapshot().match?.seats).toEqual({ white: "Olympian", black: "Hades" });

    const black = new LocalMatchSession(repo);
    await black.startCpu("black", "medium");
    expect(black.snapshot().match?.humanSeat).toBe("black");
    expect(black.snapshot().saved.some((entry) => entry.mode === "cpu")).toBe(true);
  });

  it("rejects a human command on the CPU seat and resumes a CPU save", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("white", "medium");
    await finishWhiteTurn(session);
    expect(session.snapshot().match?.state.current).toBe("black");
    await expect(session.dispatch({ type: "SkipChess" }, "white")).rejects.toThrow(
      /not this seat's turn/,
    );
    const id = session.snapshot().match?.id ?? "";
    const resumed = new LocalMatchSession(repo);
    await resumed.resume(id);
    expect(resumed.snapshot().match?.mode).toBe("cpu");
    expect(resumed.snapshot().match?.humanSeat).toBe("white");
    expect(resumed.snapshot().view).toBe("play");
  });

  it("rejects an unknown VS CPU seat", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await expect(session.startCpu("gold" as "white", "medium")).rejects.toThrow(/unknown player seat/);
  });

  it("rejects an unknown CPU difficulty on start and resume", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await expect(session.startCpu("white", "brutal" as "easy")).rejects.toThrow(
      /unknown CPU difficulty/,
    );
    await session.startCpu("white", "easy");
    const id = session.snapshot().match?.id ?? "";
    const corrupt = (await repo.load(id))!;
    corrupt.cpuDifficulty = "brutal" as "easy";
    await repo.save(corrupt);
    await expect(new LocalMatchSession(repo).resume(id)).rejects.toThrow(COPY.lobby.saveInvalid);
  });

  it("drops damaged saves from the lobby list", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    await repo.save({
      id: "damaged",
      mode: "cpu",
      seats: { white: "w", black: "b" },
      state: { current: "white", phase: "chess" },
      history: [],
      createdAt: 1,
      updatedAt: 1,
    } as unknown as LocalMatch);
    const session = new LocalMatchSession(repo);
    await session.refreshLobby();
    expect(session.snapshot().saved.some((entry) => entry.id === "damaged")).toBe(false);
    expect(await repo.load("damaged")).toBeNull();
  });

  it("rejects a damaged save on resume", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    await repo.save({
      id: "broken",
      mode: "simulation",
      seats: { white: "w", black: "b" },
      state: null,
      history: [],
      createdAt: 1,
      updatedAt: 1,
    } as unknown as LocalMatch);
    const session = new LocalMatchSession(repo);
    await expect(session.resume("broken")).rejects.toThrow(COPY.lobby.saveInvalid);
    expect(await repo.load("broken")).toBeNull();
  });

  it("resumes a CPU save that predates difficulty storage", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startCpu("black", "hardPlus");
    const id = session.snapshot().match?.id ?? "";
    const legacy = (await repo.load(id))!;
    delete legacy.cpuDifficulty;
    await repo.save(legacy);
    const resumed = new LocalMatchSession(repo);
    await resumed.resume(id);
    expect(resumed.snapshot().match?.cpuDifficulty).toBeUndefined();
  });
});
