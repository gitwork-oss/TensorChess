import { describe, expect, it } from "vitest";
import { LanMatchSession } from "../lanSession.ts";
import { PagesLanBridge } from "../pagesLan.ts";
import { FakePeer } from "./lanFakes.ts";

describe("PagesLanBridge", () => {
  it("hosts and joins a contest over a fake peer data channel", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const hostBridge = new PagesLanBridge(hostFactory);
    const guestBridge = new PagesLanBridge(guestFactory);
    hostBridge.subscribe({ onMessage: () => {}, onClose: () => {} });
    guestBridge.subscribe({ onMessage: () => {}, onClose: () => {} });
    await hostBridge.prepareHost();
    const host = new LanMatchSession(hostBridge);
    await host.host("Ada");
    const roomCode = host.snapshot().lan?.roomCode ?? "";
    const offer = await hostBridge.beginHostOffer(roomCode);
    const prepared = await guestBridge.prepareGuest(offer);
    expect(prepared.code).toBe(roomCode);
    await hostBridge.acceptHostAnswer(prepared.answer);
    await hostBridge.connect();
    const guest = new LanMatchSession(guestBridge);
    await guest.join(roomCode, "Linus");
    expect(guest.snapshot().view).toBe("play");
    hostBridge.close();
    guestBridge.close();
  });

  it("guards host and guest steps before preparation", async () => {
    const bridge = new PagesLanBridge(() => new FakePeer());
    bridge.subscribe({ onMessage: () => {}, onClose: () => {} });
    await expect(bridge.beginHostOffer("ABCD")).rejects.toThrow(/not ready/);
    await bridge.prepareHost();
    await expect(bridge.acceptHostAnswer("bad")).rejects.toThrow();
    bridge.close();
    const guestBridge = new PagesLanBridge(() => new FakePeer());
    expect(() => guestBridge.connect()).toThrow(/not prepared/);
    expect(() => guestBridge.send({ type: "create", name: "Ada" })).toThrow(/not connected/);
  });
});