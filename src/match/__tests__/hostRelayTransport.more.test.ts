import { describe, expect, it } from "vitest";
import { encodeMessage } from "../../../net/src/index.ts";
import { HostRelayTransport } from "../hostRelayTransport.ts";

describe("HostRelayTransport edge cases", () => {
  it("requires handlers before connecting", async () => {
    const relay = new HostRelayTransport();
    await expect(relay.connect()).rejects.toThrow(/missing handlers/);
  });

  it("refuses sends and guest I/O while disconnected", async () => {
    const relay = new HostRelayTransport();
    relay.subscribe({ onMessage: () => {}, onClose: () => {} });
    expect(() => relay.send({ type: "create", name: "Ada" })).toThrow(/not connected/);
    await expect(relay.connect()).resolves.toBeUndefined();
    relay.close();
    relay.close();
    expect(() =>
      relay.send({ type: "create", name: "Ada" }),
    ).toThrow(/not connected/);
  });

  it("returns guest parse errors over the guest pipe", async () => {
    const relay = new HostRelayTransport();
    const guestOut: string[] = [];
    relay.subscribe({ onMessage: () => {}, onClose: () => {} });
    await relay.connect();
    relay.attachGuest((payload) => {
      guestOut.push(payload);
    });
    relay.receiveFromGuest("not-json");
    expect(guestOut[0]).toMatch(/"type":"error"|error/);
    relay.guestLeft();
    expect(() =>
      relay.receiveFromGuest(encodeMessage({ type: "join", code: "ABCD", name: "Linus" })),
    ).toThrow(/not attached/);
  });

  it("refuses to deliver to a guest before attachGuest", async () => {
    const relay = new HostRelayTransport();
    relay.subscribe({ onMessage: () => {}, onClose: () => {} });
    await relay.connect();
    expect(() => relay.send({ type: "create", name: "Ada" })).not.toThrow();
    expect(() =>
      relay.receiveFromGuest(encodeMessage({ type: "join", code: "ABCD", name: "Linus" })),
    ).toThrow(/not attached/);
  });
});