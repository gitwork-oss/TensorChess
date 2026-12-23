import { describe, expect, it } from "vitest";
import { legalMovesFor } from "../../../engine/src/index.ts";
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
  it("starts a named local match and persists it", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);

    await session.startLocal({ white: "Ada", black: "Linus" });
    const snapshot = session.snapshot();

    expect(snapshot.view).toBe("play");
    expect(snapshot.match?.seats).toEqual({ white: "Ada", black: "Linus" });
    expect(await repo.list()).toHaveLength(1);
  });

  it("hands the device over after a full turn and can resume from storage", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startLocal({ white: "Ada", black: "Linus" });
    const id = session.snapshot().match?.id;
    expect(id).toBeTruthy();

    await finishWhiteTurn(session);
    expect(session.snapshot().view).toBe("handoff");
    expect(session.snapshot().match?.state.current).toBe("black");

    session.acknowledgeHandoff();
    expect(session.snapshot().view).toBe("play");

    const resumed = new LocalMatchSession(repo);
    await resumed.resume(id ?? "");
    expect(resumed.snapshot().match?.history.length).toBeGreaterThan(0);
    expect(resumed.snapshot().match?.state.current).toBe("black");
  });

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
});
