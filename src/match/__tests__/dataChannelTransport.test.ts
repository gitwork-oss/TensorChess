import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { encodeMessage } from "../../../net/src/index.ts";
import { DataChannelTransport, waitForChannelOpen } from "../dataChannelTransport.ts";
import { FakeChannel } from "./lanFakes.ts";

function createdPayload(code: string) {
  return encodeMessage({
    type: "created",
    code,
    seat: "white",
    seats: { white: "Ada", black: "" },
    state: createGame(),
    history: [],
  });
}

describe("waitForChannelOpen", () => {
  it("resolves immediately when the channel is already open", async () => {
    const channel = new FakeChannel();
    channel.open();
    await expect(waitForChannelOpen(channel)).resolves.toBe(channel);
  });

  it("rejects when the channel errors or closes before opening", async () => {
    const failing = new FakeChannel();
    const closed = new FakeChannel();
    const errorWait = waitForChannelOpen(failing);
    const closeWait = waitForChannelOpen(closed);
    failing.fail();
    closed.close();
    await expect(errorWait).rejects.toThrow(/failed/);
    await expect(closeWait).rejects.toThrow(/failed/);
  });
});

describe("DataChannelTransport edge cases", () => {
  it("shares one connect promise and delivers parse failures as server errors", async () => {
    const channel = new FakeChannel();
    const transport = new DataChannelTransport(async () => {
      channel.open();
      return channel;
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
    const first = transport.connect();
    const second = transport.connect();
    expect(first).toBe(second);
    await first;
    transport.send({ type: "create", name: "Ada" });
    channel.receive("not-json");
    expect(errors[0]).toMatch(/invalid|json/i);
    channel.receive("{");
    expect(errors.length).toBeGreaterThan(1);
  });

  it("ignores stale channel traffic and notifies onClose after a reconnect", async () => {
    const first = new FakeChannel();
    const second = new FakeChannel();
    let provide = first;
    const transport = new DataChannelTransport(async () => provide);
    let closed = false;
    const seen: string[] = [];
    transport.subscribe({
      onMessage: (message) => {
        if (message.type === "created") {
          seen.push(message.code);
        }
      },
      onClose: () => {
        closed = true;
      },
    });
    first.open();
    await transport.connect();
    first.receive(createdPayload("ABCD"));
    first.close();
    expect(closed).toBe(true);
    provide = second;
    closed = false;
    second.open();
    await transport.connect();
    first.receive(createdPayload("ZZZZ"));
    expect(seen).toEqual(["ABCD"]);
    transport.send({ type: "create", name: "Ada" });
  });

  it("throws when sending before connect and wraps non-Error connect failures", async () => {
    const transport = new DataChannelTransport(async () => {
      throw "nope";
    });
    transport.subscribe({ onMessage: () => {}, onClose: () => {} });
    await expect(transport.connect()).rejects.toThrow(/LAN data channel failed/);
    expect(() => transport.send({ type: "create", name: "Ada" })).toThrow(/not connected/);
  });
});