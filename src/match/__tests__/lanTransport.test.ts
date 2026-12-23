import { describe, expect, it } from "vitest";
import { BrowserLanTransport, type LanSocket } from "../lanTransport.ts";

class FakeSocket implements LanSocket {
  readyState = 0;
  readonly sent: string[] = [];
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
    if (this.readyState !== 1) {
      throw new Error("fake socket is not open");
    }
    this.sent.push(data);
  }

  close(): void {
    this.readyState = 3;
    queueMicrotask(() => {
      this.emit("close");
    });
  }

  open(): void {
    this.readyState = 1;
    this.emit("open");
  }

  emitClose(): void {
    this.readyState = 3;
    this.emit("close");
  }

  private emit(type: string, event?: { data: unknown }): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

describe("BrowserLanTransport", () => {
  it("keeps a new connection after the previous socket closes late", async () => {
    const sockets: FakeSocket[] = [];
    const transport = new BrowserLanTransport("ws://lan.test/lan", () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    });

    const first = transport.connect();
    sockets[0]?.open();
    await first;
    transport.close();

    const second = transport.connect();
    sockets[1]?.open();
    await second;
    sockets[0]?.emitClose();

    expect(() => {
      transport.send({ type: "create", name: "Ada" });
    }).not.toThrow();
    expect(sockets[1]?.sent).toHaveLength(1);
  });

  it("shares one in-flight socket when connect is called twice", async () => {
    const sockets: FakeSocket[] = [];
    const transport = new BrowserLanTransport("ws://lan.test/lan", () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    });

    const first = transport.connect();
    const second = transport.connect();
    expect(sockets).toHaveLength(1);
    sockets[0]?.open();
    await Promise.all([first, second]);
    transport.send({ type: "create", name: "Ada" });
    expect(sockets[0]?.sent).toHaveLength(1);
  });
});
