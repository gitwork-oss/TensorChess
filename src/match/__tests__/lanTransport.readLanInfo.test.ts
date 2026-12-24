import { describe, expect, it } from "vitest";
import { LAN_INFO_PATH } from "../../../net/src/index.ts";
import { BrowserLanTransport, lanSocketUrl, readLanInfo } from "../lanTransport.ts";

class FakeSocket {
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
    this.emit("close");
  }

  open(): void {
    this.readyState = 1;
    this.emit("open");
  }

  emitError(): void {
    this.emit("error");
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

describe("readLanInfo", () => {
  it("parses a valid relay info document", async () => {
    const fetchImpl = async () =>
      ({
        ok: true,
        json: async () => ({
          urls: ["http://192.168.1.2:8787"],
          port: 8787,
        }),
      }) as Response;
    await expect(readLanInfo(fetchImpl)).resolves.toEqual({
      urls: ["http://192.168.1.2:8787"],
      port: 8787,
    });
  });

  it("rejects unavailable or malformed info", async () => {
    const badStatus = async () => ({ ok: false }) as Response;
    await expect(readLanInfo(badStatus)).rejects.toThrow(/unavailable/);
    const notObject = async () =>
      ({
        ok: true,
        json: async () => null,
      }) as Response;
    await expect(readLanInfo(notObject)).rejects.toThrow(/invalid/);
    const missingFields = async () =>
      ({
        ok: true,
        json: async () => ({ urls: [], port: "bad" }),
      }) as Response;
    await expect(readLanInfo(missingFields)).rejects.toThrow(/invalid/);
    const badUrl = async () =>
      ({
        ok: true,
        json: async () => ({ urls: [""], port: 8787 }),
      }) as Response;
    await expect(readLanInfo(badUrl)).rejects.toThrow(/invalid/);
    expect(LAN_INFO_PATH).toBe("/lan-info");
  });
});

describe("lanSocketUrl", () => {
  it("uses secure sockets on https pages", () => {
    expect(lanSocketUrl({ protocol: "https:", host: "example.test" })).toBe(
      "wss://example.test/lan",
    );
    expect(lanSocketUrl({ protocol: "http:", host: "example.test" })).toBe(
      "ws://example.test/lan",
    );
  });
});

describe("BrowserLanTransport extra paths", () => {
  it("rejects connect on socket errors and emits handler errors on bad payloads", async () => {
    const sockets: FakeSocket[] = [];
    const transport = new BrowserLanTransport("ws://lan.test/lan", () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    });
    const errors: string[] = [];
    transport.subscribe({
      onMessage: (message) => {
        if (message.type === "error") {
          errors.push(message.message);
        }
      },
      onClose: () => {},
    });
    const pending = transport.connect();
    sockets[0]?.emitError();
    await expect(pending).rejects.toThrow(/LAN relay/);
    const retry = transport.connect();
    sockets[1]?.open();
    await retry;
    sockets[1]?.receive("not-json");
    expect(errors[0]).toMatch(/invalid|json/i);
    transport.close();
    expect(() => transport.send({ type: "create", name: "Ada" })).toThrow(/not connected/);
  });

  it("returns immediately when the socket is already open", async () => {
    const sockets: FakeSocket[] = [];
    const transport = new BrowserLanTransport("ws://lan.test/lan", () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    });
    const first = transport.connect();
    sockets[0]?.open();
    await first;
    await expect(transport.connect()).resolves.toBeUndefined();
    expect(sockets).toHaveLength(1);
  });
});