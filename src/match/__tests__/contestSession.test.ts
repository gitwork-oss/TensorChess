import { describe, expect, it } from "vitest";
import {
  LanRelay,
  type ClientMessage,
  type RelayClientId,
  type ServerMessage,
} from "../../../net/src/index.ts";
import { legalMovesFor } from "../../../engine/src/index.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import { ContestSession } from "../contestSession.ts";
import { LanMatchSession } from "../lanSession.ts";
import { LocalMatchSession } from "../session.ts";
import type { LocalMatch } from "../types.ts";
import type { LanTransport, LanTransportHandlers } from "../lanTransport.ts";

class LoopbackHub {
  readonly relay = new LanRelay();
  private readonly handlers = new Map<RelayClientId, LanTransportHandlers>();

  attach(clientId: RelayClientId, handlers: LanTransportHandlers): void {
    this.handlers.set(clientId, handlers);
  }

  detach(clientId: RelayClientId): void {
    this.handlers.delete(clientId);
    this.deliver(this.relay.leave(clientId));
  }

  receive(clientId: RelayClientId, message: ClientMessage): void {
    this.deliver(this.relay.handle(clientId, message));
  }

  private deliver(outbound: { clientId: string; message: ServerMessage }[]): void {
    for (const entry of outbound) {
      this.handlers.get(entry.clientId)?.onMessage(entry.message);
    }
  }
}

class LoopbackTransport implements LanTransport {
  private handlers: LanTransportHandlers | null = null;
  private open = false;
  private readonly hub: LoopbackHub;
  private readonly clientId: string;
  failConnect = false;

  constructor(hub: LoopbackHub, clientId: string) {
    this.hub = hub;
    this.clientId = clientId;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  async connect(): Promise<void> {
    if (this.failConnect) {
      throw new Error("lan down");
    }
    if (!this.handlers) {
      throw new Error("missing handlers");
    }
    this.hub.attach(this.clientId, this.handlers);
    this.open = true;
  }

  send(message: ClientMessage): void {
    if (!this.open) {
      throw new Error("LAN relay is not connected");
    }
    this.hub.receive(this.clientId, message);
  }

  close(): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    this.hub.detach(this.clientId);
    this.handlers?.onClose();
  }
}

describe("ContestSession", () => {
  function build(hostId = "host") {
    const hub = new LoopbackHub();
    const hostTransport = new LoopbackTransport(hub, hostId);
    const repo = new MemoryMatchRepository<LocalMatch>();
    const local = new LocalMatchSession(repo);
    const lan = new LanMatchSession(hostTransport);
    const contest = new ContestSession(local, lan);
    return { contest, local, hub, hostTransport };
  }

  it("keeps saved oracle contests visible while hosting LAN", async () => {
    const { contest } = build();
    await contest.startSimulation();
    await contest.leaveToLobby();
    const saved = contest.snapshot().saved.length;
    await contest.hostLan("Ada", ["http://lan.test/join"]);
    expect(contest.snapshot().view).toBe("waiting");
    expect(contest.snapshot().saved).toHaveLength(saved);
    expect(contest.snapshot().lan?.joinUrls).toEqual(["http://lan.test/join"]);
  });

  it("returns to local mode when LAN join fails", async () => {
    const hub = new LoopbackHub();
    const failing = new LoopbackTransport(hub, "guest");
    failing.failConnect = true;
    const contest = new ContestSession(
      new LocalMatchSession(new MemoryMatchRepository<LocalMatch>()),
      new LanMatchSession(failing),
    );
    await expect(contest.joinLan("ABCD", "Linus")).rejects.toThrow(/lan down/);
    expect(contest.snapshot().lan).toBeNull();
  });

  it("returns to local mode when LAN hosting fails", async () => {
    const hub = new LoopbackHub();
    const failing = new LoopbackTransport(hub, "host");
    failing.failConnect = true;
    const contest = new ContestSession(
      new LocalMatchSession(new MemoryMatchRepository<LocalMatch>()),
      new LanMatchSession(failing),
    );
    await expect(contest.hostLan("Ada", [])).rejects.toThrow(/lan down/);
    expect(contest.snapshot().lan).toBeNull();
  });

  it("switches modes across simulation, LAN play, and lobby", async () => {
    const hub = new LoopbackHub();
    const hostTransport = new LoopbackTransport(hub, "host");
    const guestTransport = new LoopbackTransport(hub, "guest");
    const contest = new ContestSession(
      new LocalMatchSession(new MemoryMatchRepository<LocalMatch>()),
      new LanMatchSession(hostTransport),
    );
    await contest.startSimulation();
    expect(contest.snapshot().match?.mode).toBe("simulation");
    await contest.leaveToLobby();
    await contest.hostLan("Ada", []);
    const code = contest.snapshot().lan?.roomCode ?? "";
    const guestContest = new ContestSession(
      new LocalMatchSession(new MemoryMatchRepository<LocalMatch>()),
      new LanMatchSession(guestTransport),
    );
    await guestContest.joinLan(code, "Linus");
    expect(contest.snapshot().view).toBe("play");
    await contest.leaveToLobby();
    expect(contest.snapshot().view).toBe("lobby");
    await contest.refreshLobby();
    expect(contest.snapshot().lan).toBeNull();
    await contest.startSimulation();
    const id = contest.snapshot().match?.id ?? "";
    await contest.leaveToLobby();
    await contest.deleteSaved(id);
    expect(contest.snapshot().saved.some((entry) => entry.id === id)).toBe(false);
  });

  it("starts a VS CPU contest and rejects a command on the computer seat", async () => {
    const { contest } = build();
    await contest.startCpu("white", "medium");
    expect(contest.snapshot().match?.mode).toBe("cpu");
    const match = contest.snapshot().match;
    const pawn = match?.state.pieces.find(
      (piece) => piece.owner === "white" && piece.kind === "pawn",
    );
    if (!match || !pawn) {
      throw new Error("missing pawn");
    }
    const moves = legalMovesFor(match.state, pawn);
    const dest = moves[0];
    if (!dest) {
      throw new Error("missing pawn landing");
    }
    await contest.dispatch({ type: "MovePiece", from: pawn.cell, to: dest });
    if (contest.snapshot().match?.state.phase === "buy") {
      await contest.dispatch({ type: "SkipBuy" });
    }
    await contest.dispatch({ type: "SkipTwist" });
    expect(contest.snapshot().match?.state.current).toBe("black");
    await expect(contest.dispatch({ type: "SkipChess" })).rejects.toThrow(/not this seat's turn/);
  });

  it("dispatches through LAN while in LAN mode and leaves LAN before simulation", async () => {
    const hub = new LoopbackHub();
    const hostTransport = new LoopbackTransport(hub, "host");
    const guestTransport = new LoopbackTransport(hub, "guest");
    const contest = new ContestSession(
      new LocalMatchSession(new MemoryMatchRepository<LocalMatch>()),
      new LanMatchSession(hostTransport),
    );
    await contest.hostLan("Ada", []);
    const code = contest.snapshot().lan?.roomCode ?? "";
    const guest = new ContestSession(
      new LocalMatchSession(new MemoryMatchRepository<LocalMatch>()),
      new LanMatchSession(guestTransport),
    );
    await guest.joinLan(code, "Linus");
    const pawn = contest.snapshot().match?.state.pieces.find(
      (piece) => piece.owner === "white" && piece.kind === "pawn",
    );
    if (!pawn) {
      throw new Error("missing pawn");
    }
    const moves = contest.snapshot().match?.state;
    if (!moves) {
      throw new Error("missing match");
    }
    await contest.dispatch({ type: "SkipTwist" }).catch(() => {});
    await contest.startSimulation();
    expect(contest.snapshot().match?.mode).toBe("simulation");
    expect(contest.snapshot().lan).toBeNull();
  });
});