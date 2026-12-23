import { describe, expect, it } from "vitest";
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
});
