import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import {
  MAX_LAN_MESSAGE_CHARS,
  decodeJson,
  encodeMessage,
  parseServerMessage,
} from "../../../net/src/index.ts";
import { DataChannelTransport, type LanDataChannel } from "../dataChannelTransport.ts";
import { HostRelayTransport } from "../hostRelayTransport.ts";
import { LanMatchSession } from "../lanSession.ts";

class FakeChannel implements LanDataChannel {
  readyState = "open";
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

  send(_data: string): void {
    throw new Error("not used in security tests");
  }

  close(): void {}

  receive(data: string): void {
    this.emit("message", { data });
  }

  private emit(type: string, event?: { data: unknown }): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

describe("LAN security integration", () => {
  it("surfaces parse errors to the guest instead of applying shallow state", async () => {
    const channel = new FakeChannel();
    const transport = new DataChannelTransport(async () => channel);
    const session = new LanMatchSession(transport);
    await transport.connect();

    channel.receive(
      JSON.stringify({
        type: "state",
        state: { current: "white", phase: "chess" },
        history: [],
      }),
    );

    expect(session.snapshot().notice).toMatch(/state\./);
    expect(session.snapshot().match).toBeNull();
  });

  it("rejects oversized payloads on the guest data channel", async () => {
    const channel = new FakeChannel();
    const transport = new DataChannelTransport(async () => channel);
    const session = new LanMatchSession(transport);
    await transport.connect();

    channel.receive("}".repeat(MAX_LAN_MESSAGE_CHARS + 1));

    expect(session.snapshot().notice).toMatch(/too large/);
  });

  it("keeps host relay commands authoritative after join", async () => {
    const hostTransport = new HostRelayTransport();
    const host = new LanMatchSession(hostTransport);
    await host.host("Ada");
    const code = host.snapshot().lan?.roomCode ?? "";
    hostTransport.attachGuest(() => {});
    hostTransport.receiveFromGuest(
      encodeMessage({ type: "join", code, name: "Linus" }),
    );
    expect(host.snapshot().view).toBe("play");

    const before = host.snapshot().match?.state;
    hostTransport.receiveFromGuest(
      encodeMessage({
        type: "command",
        command: { type: "SkipTwist" },
      }),
    );
    expect(host.snapshot().match?.state).toEqual(before);
  });

  it("accepts relay state that matches the engine shape", () => {
    const state = createGame();
    const message = parseServerMessage(
      decodeJson(
        encodeMessage({
          type: "state",
          state,
          history: [],
        }),
      ),
    );
    expect(message.type).toBe("state");
  });
});