import { describe, expect, it } from "vitest";
import { legalMovesFor, type PlayerId } from "../../../engine/src/index.ts";
import {
  LanRelay,
  type ClientMessage,
  type RelayClientId,
  type ServerMessage,
} from "../../../net/src/index.ts";
import { LanMatchSession } from "../lanSession.ts";
import type { LanTransport, LanTransportHandlers } from "../lanTransport.ts";
import { canControlSeat, turnStatusLine } from "../turnCopy.ts";
import {
  lanNeedsLocalRelay,
  pagesJoinUrl,
  preferredLanJoinUrl,
  usesBrowserPeerRelay,
} from "../../lanAccess.ts";

class LoopbackHub {
  readonly relay = new LanRelay();
  private readonly handlers = new Map<RelayClientId, LanTransportHandlers>();

  attach(clientId: RelayClientId, handlers: LanTransportHandlers): void {
    this.handlers.set(clientId, handlers);
  }

  detach(clientId: RelayClientId): void {
    this.handlers.delete(clientId);
    const outbound = this.relay.leave(clientId);
    this.deliver(outbound);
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

  constructor(hub: LoopbackHub, clientId: string) {
    this.hub = hub;
    this.clientId = clientId;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  async connect(): Promise<void> {
    if (!this.handlers) {
      throw new Error("loopback transport is missing handlers");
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

function firstMove(session: LanMatchSession, owner: PlayerId) {
  const match = session.snapshot().match;
  if (!match) {
    throw new Error("missing LAN match");
  }
  const pawn = match.state.pieces.find((piece) => piece.owner === owner && piece.kind === "pawn");
  if (!pawn) {
    throw new Error("missing pawn");
  }
  const to = legalMovesFor(match.state, pawn)[0];
  if (!to) {
    throw new Error("pawn has no legal move");
  }
  return { type: "MovePiece" as const, from: pawn.cell, to };
}

describe("LanMatchSession", () => {
  it("hosts as Olympian, seats the guest as Hades, and shares state", async () => {
    const hub = new LoopbackHub();
    const host = new LanMatchSession(new LoopbackTransport(hub, "host"));
    const guest = new LanMatchSession(new LoopbackTransport(hub, "guest"));

    await host.host("Ada");
    expect(host.snapshot().view).toBe("waiting");
    expect(host.snapshot().lan?.seat).toBe("white");
    expect(host.snapshot().lan?.playCountId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    const code = host.snapshot().lan?.roomCode ?? "";
    expect(code).toHaveLength(4);

    await guest.join(code, "Linus");
    expect(host.snapshot().view).toBe("play");
    expect(guest.snapshot().view).toBe("play");
    expect(guest.snapshot().lan?.seat).toBe("black");
    expect(guest.snapshot().lan?.playCountId).toBeNull();
    expect(host.snapshot().match?.seats).toEqual({ white: "Ada", black: "Linus" });

    await expect(guest.dispatch(firstMove(guest, "white"))).rejects.toThrow(/not this seat's turn/);

    const move = firstMove(host, "white");
    await host.dispatch(move);
    expect(host.snapshot().match?.state.lastMove).toEqual({ from: move.from, to: move.to });
    expect(guest.snapshot().match?.state).toEqual(host.snapshot().match?.state);
    expect(host.snapshot().match?.history).toEqual([move]);
    expect(guest.snapshot().match?.history).toEqual([move]);
  });

  it("finishes Olympian's turn and accepts the Hades reply", async () => {
    const hub = new LoopbackHub();
    const host = new LanMatchSession(new LoopbackTransport(hub, "host"));
    const guest = new LanMatchSession(new LoopbackTransport(hub, "guest"));
    await host.host("Ada");
    await guest.join(host.snapshot().lan?.roomCode ?? "", "Linus");

    const open = firstMove(host, "white");
    await host.dispatch(open);
    if (host.snapshot().match?.state.phase === "buy") {
      await host.dispatch({ type: "SkipBuy" });
    }
    await host.dispatch({ type: "SkipTwist" });
    expect(host.snapshot().match?.state.current).toBe("black");
    expect(guest.snapshot().match?.state.current).toBe("black");
    expect(host.snapshot().lan?.seat).toBe("white");
    expect(guest.snapshot().lan?.seat).toBe("black");

    const reply = firstMove(guest, "black");
    await guest.dispatch(reply);
    expect(guest.snapshot().match?.state.lastMove).toEqual({ from: reply.from, to: reply.to });
    expect(host.snapshot().match?.state).toEqual(guest.snapshot().match?.state);
    expect(host.snapshot().match?.history).toEqual(guest.snapshot().match?.history);
    expect(host.snapshot().match?.history.at(-1)).toEqual(reply);
  });

  it("buffers peerSignal until the guest subscribes", async () => {
    const hub = new LoopbackHub();
    const host = new LanMatchSession(new LoopbackTransport(hub, "host"));
    const guest = new LanMatchSession(new LoopbackTransport(hub, "guest"));
    await host.host("Ada");
    await guest.join(host.snapshot().lan?.roomCode ?? "", "Linus");

    host.sendPeerSignal("chat-offer");
    const payloads: string[] = [];
    guest.onPeerSignal((payload) => {
      payloads.push(payload);
    });
    expect(payloads).toEqual(["chat-offer"]);
  });

  it("rejects an illegal host command without changing the shared state", async () => {
    const hub = new LoopbackHub();
    const host = new LanMatchSession(new LoopbackTransport(hub, "host"));
    const guest = new LanMatchSession(new LoopbackTransport(hub, "guest"));
    await host.host("Ada");
    await guest.join(host.snapshot().lan?.roomCode ?? "", "Linus");
    const before = host.snapshot().match?.state;
    await expect(host.dispatch({ type: "SkipBuy" })).rejects.toThrow(/Buy phase|buy/i);
    expect(host.snapshot().match?.state).toEqual(before);
    expect(guest.snapshot().match?.state).toEqual(before);
  });
});

describe("turn copy", () => {
  const copy = {
    toMove: "Ada to move",
    yourTurn: "Your turn, Ada",
    waitingTurn: "Waiting for Ada",
    turnMeta: "240 drachmae · turn 1",
  };

  it("names the champion to move in local play", () => {
    expect(
      turnStatusLine({
        current: "white",
        lanSeat: null,
        copy,
      }),
    ).toBe("Ada to move · 240 drachmae · turn 1");
  });

  it("tells each LAN device whether it may act", () => {
    expect(
      turnStatusLine({
        current: "white",
        lanSeat: "white",
        copy,
      }),
    ).toBe("Your turn, Ada · 240 drachmae · turn 1");
    expect(
      turnStatusLine({
        current: "white",
        lanSeat: "black",
        copy,
      }),
    ).toBe("Waiting for Ada · 240 drachmae · turn 1");
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: "black",
        current: "white",
      }),
    ).toBe(false);
  });
});

describe("LAN access", () => {
  it("uses the in-browser peer relay on GitHub Pages", () => {
    expect(usesBrowserPeerRelay("gitwork-oss.github.io", "/TensorChess/")).toBe(true);
    expect(lanNeedsLocalRelay("gitwork-oss.github.io", "/TensorChess/")).toBe(true);
    expect(usesBrowserPeerRelay("localhost", "/")).toBe(false);
    expect(pagesJoinUrl("https://gitwork-oss.github.io", "/TensorChess/")).toBe(
      "https://gitwork-oss.github.io/TensorChess/",
    );
  });

  it("prints the Wi-Fi join URL when the host opened localhost", () => {
    expect(
      preferredLanJoinUrl(
        [
          "http://127.0.0.1:8787",
          "http://192.168.1.165:8787",
          "http://192.168.2.1:8787",
        ],
        "localhost",
        "http://localhost:8787",
      ),
    ).toBe("http://192.168.1.165:8787");
  });

  it("prints the page origin when the host already opened a LAN address", () => {
    expect(
      preferredLanJoinUrl(
        ["http://127.0.0.1:8787", "http://192.168.1.165:8787"],
        "192.168.1.165",
        "http://192.168.1.165:8787",
      ),
    ).toBe("http://192.168.1.165:8787");
  });
});
