import { describe, expect, it } from "vitest";
import { legalMovesFor, type PlayerId } from "../../../engine/src/index.ts";
import {
  decodeJson,
  encodeMessage,
  parseServerMessage,
  type ClientMessage,
  type ServerMessage,
} from "../../../net/src/index.ts";
import { HostRelayTransport } from "../hostRelayTransport.ts";
import { LanMatchSession } from "../lanSession.ts";
import { DataChannelTransport, type LanDataChannel } from "../dataChannelTransport.ts";
import type { LanTransport, LanTransportHandlers } from "../lanTransport.ts";

class FakeChannel implements LanDataChannel {
  readyState = "connecting";
  peer: FakeChannel | null = null;
  private readonly listeners = new Map<string, Set<(event?: { data: unknown }) => void>>();

  addEventListener(type: "open" | "close" | "error", listener: () => void): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  addEventListener(
    type: "open" | "close" | "error" | "message",
    listener: (() => void) | ((event: { data: unknown }) => void),
  ): void {
    const bucket = this.listeners.get(type) ?? new Set();
    bucket.add(listener as (event?: { data: unknown }) => void);
    this.listeners.set(type, bucket);
  }

  send(data: string): void {
    if (this.readyState !== "open" || !this.peer) {
      throw new Error("fake channel is not open");
    }
    this.peer.receive(data);
  }

  close(): void {
    if (this.readyState === "closed") {
      return;
    }
    this.readyState = "closed";
    this.emit("close");
    this.peer?.close();
  }

  open(): void {
    this.readyState = "open";
    this.emit("open");
  }

  receive(data: string): void {
    this.emit("message", { data });
  }

  private emit(type: string, event?: { data: unknown }): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

function pairChannels(): { host: FakeChannel; guest: FakeChannel } {
  const host = new FakeChannel();
  const guest = new FakeChannel();
  host.peer = guest;
  guest.peer = host;
  return { host, guest };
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

class GuestPipe implements LanTransport {
  private handlers: LanTransportHandlers | null = null;
  private open = false;
  private readonly host: HostRelayTransport;

  constructor(host: HostRelayTransport) {
    this.host = host;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  async connect(): Promise<void> {
    this.open = true;
    this.host.attachGuest((payload) => {
      const message = parseServerMessage(decodeJson(payload));
      this.handlers?.onMessage(message);
    });
  }

  send(message: ClientMessage): void {
    if (!this.open) {
      throw new Error("LAN relay is not connected");
    }
    this.host.receiveFromGuest(encodeMessage(message));
  }

  close(): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    this.host.guestLeft();
    this.handlers?.onClose();
  }
}

describe("HostRelayTransport", () => {
  it("creates a room, seats the guest, and applies a host command", async () => {
    const hostTransport = new HostRelayTransport();
    const host = new LanMatchSession(hostTransport);
    const guest = new LanMatchSession(new GuestPipe(hostTransport));

    await host.host("Ada");
    expect(host.snapshot().view).toBe("waiting");
    expect(host.snapshot().lan?.seat).toBe("white");
    const code = host.snapshot().lan?.roomCode ?? "";

    await guest.join(code, "Linus");
    expect(host.snapshot().view).toBe("play");
    expect(guest.snapshot().lan?.seat).toBe("black");

    await expect(guest.dispatch(firstMove(guest, "white"))).rejects.toThrow(/not this seat's turn/);

    const move = firstMove(host, "white");
    await host.dispatch(move);
    expect(guest.snapshot().match?.state).toEqual(host.snapshot().match?.state);
    expect(host.snapshot().match?.history).toEqual([move]);
  });

  it("tells the host when the guest leaves", async () => {
    const hostTransport = new HostRelayTransport();
    const seen: ServerMessage[] = [];
    hostTransport.subscribe({
      onMessage: (message) => {
        seen.push(message);
      },
      onClose: () => {},
    });
    await hostTransport.connect();
    hostTransport.send({ type: "create", name: "Ada" });
    const created = seen.find((message) => message.type === "created");
    if (!created || created.type !== "created") {
      throw new Error("missing created");
    }
    hostTransport.attachGuest(() => {});
    hostTransport.receiveFromGuest(encodeMessage({ type: "join", code: created.code, name: "Linus" }));
    hostTransport.guestLeft();
    expect(seen.at(-1)).toEqual({ type: "peerLeft" });
  });
});

describe("DataChannelTransport", () => {
  it("lets a guest session join the in-tab host relay", async () => {
    const channels = pairChannels();
    const hostTransport = new HostRelayTransport();
    hostTransport.subscribe({
      onMessage: () => {},
      onClose: () => {},
    });
    await hostTransport.connect();
    hostTransport.attachGuest((payload) => {
      channels.host.send(payload);
    });
    channels.host.addEventListener("message", (event) => {
      hostTransport.receiveFromGuest(String(event.data));
    });
    channels.host.addEventListener("close", () => {
      hostTransport.guestLeft();
    });

    const host = new LanMatchSession(hostTransport);
    const guestTransport = new DataChannelTransport(async () => {
      channels.host.open();
      channels.guest.open();
      return channels.guest;
    });
    const guest = new LanMatchSession(guestTransport);

    await host.host("Ada");
    await guest.join(host.snapshot().lan?.roomCode ?? "", "Linus");
    expect(guest.snapshot().view).toBe("play");
    expect(host.snapshot().match?.seats).toEqual({ white: "Ada", black: "Linus" });

    const move = firstMove(host, "white");
    await host.dispatch(move);
    expect(guest.snapshot().match?.history).toEqual([move]);
  });
});
