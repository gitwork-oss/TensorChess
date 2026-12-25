import { afterEach, describe, expect, it, vi } from "vitest";
import * as engine from "../../../engine/src/index.ts";
import {
  legalCommands,
  legalMovesFor,
  type GameState,
  type Piece,
} from "../../../engine/src/index.ts";
import { LanRelay } from "../relay.ts";
import type { ServerMessage } from "../protocol.ts";

function messageFor(
  outbound: { clientId: string; message: ServerMessage }[],
  clientId: string,
): ServerMessage {
  const found = outbound.find((entry) => entry.clientId === clientId);
  if (!found) {
    throw new Error(`missing outbound message for ${clientId}`);
  }
  return found.message;
}

function firstWhiteMove(state: GameState) {
  const pawn = state.pieces.find((piece: Piece) => piece.owner === "white" && piece.kind === "pawn");
  if (!pawn) {
    throw new Error("missing white pawn");
  }
  const moves = legalMovesFor(state, pawn);
  const to = moves[0];
  if (!to) {
    throw new Error("white pawn has no legal move");
  }
  return { type: "MovePiece" as const, from: pawn.cell, to };
}

describe("LanRelay", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a room for the host and seats the guest as Hades", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    expect(created.type).toBe("created");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    expect(created.seat).toBe("white");
    expect(created.seats.white).toBe("Ada");
    expect(created.code).toHaveLength(4);

    const joined = relay.join("guest", created.code, "Linus");
    const guest = messageFor(joined, "guest");
    const host = messageFor(joined, "host");
    expect(guest.type).toBe("joined");
    expect(host.type).toBe("ready");
    if (guest.type !== "joined" || host.type !== "ready") {
      throw new Error("expected join handshake");
    }
    expect(guest.seat).toBe("black");
    expect(guest.seats).toEqual({ white: "Ada", black: "Linus" });
    expect(host.seats).toEqual(guest.seats);
    expect(guest.state.current).toBe("white");
  });

  it("lets the host apply a legal command and broadcasts the same state", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    const move = firstWhiteMove(created.state);
    const outbound = relay.command("host", move);
    const hostState = messageFor(outbound, "host");
    const guestState = messageFor(outbound, "guest");
    expect(hostState.type).toBe("state");
    expect(guestState.type).toBe("state");
    if (hostState.type !== "state" || guestState.type !== "state") {
      throw new Error("expected state");
    }
    expect(hostState.state).toEqual(guestState.state);
    expect(hostState.state.lastMove).toEqual({ from: move.from, to: move.to });
    expect(hostState.history).toEqual([move]);
    expect(guestState.history).toEqual([move]);
  });

  it("rejects a guest command on Olympian's turn and an illegal host command", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    const guestMove = firstWhiteMove(created.state);
    const guestReject = messageFor(relay.command("guest", guestMove), "guest");
    expect(guestReject).toEqual({ type: "error", message: "It is not this seat's turn" });

    const illegal = messageFor(relay.command("host", { type: "SkipBuy" }), "host");
    expect(illegal.type).toBe("error");
    if (illegal.type !== "error") {
      throw new Error("expected error");
    }
    expect(illegal.message.length).toBeGreaterThan(0);

    const stillLegal = legalCommands(created.state);
    expect(stillLegal.length).toBeGreaterThan(0);
  });

  it("rejects commands before the guest arrives and unknown rooms", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    const early = messageFor(relay.command("host", { type: "SkipChess" }), "host");
    expect(early).toEqual({ type: "error", message: "The contest has not started" });
    const missing = messageFor(relay.join("guest", "ZZZZ", "Linus"), "guest");
    expect(missing).toEqual({ type: "error", message: "Room was not found" });
  });

  it("rejects duplicate room membership and invalid join attempts", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    expect(messageFor(relay.create("host", "Again"), "host")).toEqual({
      type: "error",
      message: "This device is already in a room",
    });
    relay.join("guest", created.code, "Linus");
    expect(messageFor(relay.join("extra", created.code, "Bob"), "extra")).toEqual({
      type: "error",
      message: "Room is already full",
    });
    expect(messageFor(relay.join("guest", "%%%%", "x"), "guest")).toEqual({
      type: "error",
      message: "This device is already in a room",
    });
    expect(messageFor(relay.join("stranger", "%%%%", "x"), "stranger")).toEqual({
      type: "error",
      message: "Room code is invalid",
    });
  });

  it("forwards opaque peer signals only after the guest joins", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    const early = messageFor(relay.handle("host", { type: "peerSignal", payload: "offer" }), "host");
    expect(early).toEqual({ type: "error", message: "The contest has not started" });

    relay.join("guest", created.code, "Linus");
    const fromHost = relay.handle("host", { type: "peerSignal", payload: "host-ice" });
    expect(messageFor(fromHost, "guest")).toEqual({ type: "peerSignal", payload: "host-ice" });
    const fromGuest = relay.handle("guest", { type: "peerSignal", payload: "guest-sdp" });
    expect(messageFor(fromGuest, "host")).toEqual({ type: "peerSignal", payload: "guest-sdp" });
  });

  it("uses default names when create or join names are blank", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "   "), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    expect(created.seats.white.length).toBeGreaterThan(0);
    const joined = relay.join("guest", created.code, "  ");
    const guest = messageFor(joined, "guest");
    if (guest.type !== "joined") {
      throw new Error("expected joined");
    }
    expect(guest.seats.black.length).toBeGreaterThan(0);
  });

  it("routes create, join, and command through handle", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.handle("host", { type: "create", name: "Ada" }), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    const joined = relay.handle("guest", { type: "join", code: created.code, name: "Linus" });
    expect(messageFor(joined, "guest").type).toBe("joined");
    const move = firstWhiteMove(created.state);
    expect(messageFor(relay.handle("host", { type: "command", command: move }), "host").type).toBe(
      "state",
    );
  });

  it("routes leave through handle and notifies the peer", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    const hostLeft = relay.handle("host", { type: "leave" });
    expect(hostLeft).toEqual([{ clientId: "guest", message: { type: "peerLeft" } }]);
    expect(relay.leave("ghost")).toEqual([]);
  });

  it("drops leave cleanup when the room record is already gone", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    const rooms = (relay as unknown as { rooms: Map<string, unknown> }).rooms;
    rooms.delete(created.code);
    expect(relay.leave("host")).toEqual([]);
  });

  it("broadcasts only to the host when the guest seat is missing at send time", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    const rooms = (relay as unknown as { rooms: Map<string, { guestId: string | null }> }).rooms;
    const room = rooms.get(created.code);
    if (!room) {
      throw new Error("missing room");
    }
    let guestReads = 0;
    Object.defineProperty(room, "guestId", {
      configurable: true,
      get() {
        guestReads += 1;
        return guestReads === 1 ? "guest" : null;
      },
    });
    const outbound = relay.command("host", firstWhiteMove(created.state));
    expect(outbound).toHaveLength(1);
    expect(outbound[0]?.clientId).toBe("host");
  });

  it("removes the host client binding when the guest leaves", () => {
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    relay.leave("guest");
    expect(messageFor(relay.command("host", { type: "SkipChess" }), "host")).toEqual({
      type: "error",
      message: "This device is not in a room",
    });
  });

  it("closes a lone host room without notifying anyone", () => {
    const relay = new LanRelay();
    messageFor(relay.create("host", "Ada"), "host");
    expect(relay.leave("host")).toEqual([]);
    expect(relay.roomCount()).toBe(0);
  });

  it("rejects commands from an unseated client and when the room vanishes", () => {
    const relay = new LanRelay();
    expect(messageFor(relay.command("solo", { type: "SkipChess" }), "solo")).toEqual({
      type: "error",
      message: "This device is not in a room",
    });
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    const rooms = (relay as unknown as { rooms: Map<string, unknown> }).rooms;
    rooms.delete(created.code);
    expect(messageFor(relay.command("host", { type: "SkipChess" }), "host")).toEqual({
      type: "error",
      message: "Room was not found",
    });
  });

  it("surfaces non-Error throws from apply as illegal commands", () => {
    vi.spyOn(engine, "apply").mockImplementation(() => {
      throw "bad";
    });
    const relay = new LanRelay();
    const created = messageFor(relay.create("host", "Ada"), "host");
    if (created.type !== "created") {
      throw new Error("expected created");
    }
    relay.join("guest", created.code, "Linus");
    expect(messageFor(relay.command("host", { type: "SkipChess" }), "host")).toEqual({
      type: "error",
      message: "Illegal command",
    });
  });

  it("retries room code allocation and fails after repeated collisions", () => {
    const bytes = new Uint8Array(4);
    const spy = vi.spyOn(crypto, "getRandomValues").mockImplementation((arr) => {
      (arr as Uint8Array).set(bytes);
      return arr;
    });
    const relay = new LanRelay();
    messageFor(relay.create("host1", "A"), "host1");
    expect(() => relay.create("host2", "B")).toThrow(/Could not allocate a room code/);
    spy.mockRestore();

    let calls = 0;
    vi.spyOn(crypto, "getRandomValues").mockImplementation((arr) => {
      const view = arr as Uint8Array;
      view.fill(calls === 0 ? 0 : 1);
      calls += 1;
      return arr;
    });
    const retryRelay = new LanRelay();
    messageFor(retryRelay.create("h1", "A"), "h1");
    calls = 0;
    expect(messageFor(retryRelay.create("h2", "B"), "h2").type).toBe("created");
  });

  it("throws when the room code alphabet cannot produce characters", async () => {
    vi.resetModules();
    vi.doMock("../protocol.ts", async (importOriginal) => {
      const actual = await importOriginal<typeof import("../protocol.ts")>();
      return { ...actual, ROOM_CODE_ALPHABET: "" };
    });
    const { LanRelay: EmptyAlphabetRelay } = await import("../relay.ts");
    expect(() => new EmptyAlphabetRelay().create("host", "Ada")).toThrow(/room code alphabet is empty/);

    vi.resetModules();
    vi.doMock("../protocol.ts", async (importOriginal) => {
      const actual = await importOriginal<typeof import("../protocol.ts")>();
      const emptyCharAlphabet = { length: 1, 0: "" } as unknown as string;
      return { ...actual, ROOM_CODE_ALPHABET: emptyCharAlphabet };
    });
    const { LanRelay: EmptyCharRelay } = await import("../relay.ts");
    expect(() => new EmptyCharRelay().create("host", "Ada")).toThrow(/room code alphabet is empty/);

    vi.doUnmock("../protocol.ts");
    vi.resetModules();
  });
});