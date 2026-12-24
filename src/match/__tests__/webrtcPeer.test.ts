import { describe, expect, it } from "vitest";
import { encodeLanInvite } from "../invite.ts";
import {
  GuestPeerHandshake,
  HostPeerHandshake,
  LAN_DATA_CHANNEL,
  LAN_STUN_SERVER,
} from "../webrtcPeer.ts";
import { FakePeer } from "./lanFakes.ts";

describe("webrtcPeer constants", () => {
  it("exposes the LAN channel label and STUN server", () => {
    expect(LAN_DATA_CHANNEL).toBe("lan");
    expect(LAN_STUN_SERVER).toContain("stun:");
  });
});

describe("HostPeerHandshake", () => {
  it("creates an offer invite and completes the answer handshake", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const host = new HostPeerHandshake(hostFactory);
    const invite = await host.createOfferInvite("AB2C");
    const guest = await GuestPeerHandshake.fromOffer(invite, guestFactory);
    const channel = await host.acceptAnswer(guest.answer);
    expect(channel.readyState).toBe("open");
    host.close();
    guest.close();
  });

  it("rejects wrong invite kinds and room codes", async () => {
    const pairA = FakePeer.pair();
    const host = new HostPeerHandshake(pairA.hostFactory);
    await host.createOfferInvite("AB2C");
    const pairB = FakePeer.pair();
    const otherGuest = await GuestPeerHandshake.fromOffer(
      await new HostPeerHandshake(pairB.hostFactory).createOfferInvite("WXYZ"),
      pairB.guestFactory,
    );
    await expect(host.acceptAnswer(otherGuest.answer)).rejects.toThrow(/does not match/);
    const offerAsAnswer = encodeLanInvite({
      v: 1,
      kind: "offer",
      code: "AB2C",
      type: "offer",
      sdp: "v=0\r\noffer",
    });
    await expect(host.acceptAnswer(offerAsAnswer)).rejects.toThrow(/guest answer/i);
    host.close();
    otherGuest.close();
  });

  it("requires a data channel before accepting an answer", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const host = new HostPeerHandshake(hostFactory);
    const invite = await host.createOfferInvite("AB2C");
    const guest = await GuestPeerHandshake.fromOffer(invite, guestFactory);
    host.close();
    await expect(host.acceptAnswer(guest.answer)).rejects.toThrow(/Host data channel is missing/);
    guest.close();
  });

  it("waits for ICE gathering to finish", async () => {
    const { hostFactory } = FakePeer.pair("gathering", "complete");
    const host = new HostPeerHandshake(hostFactory);
    const pending = host.createOfferInvite("AB2C");
    const peer = hostFactory() as import("./lanFakes.ts").FakePeer;
    peer.completeIceGathering();
    await expect(pending).resolves.toMatch(/[A-Za-z0-9_-]+/);
    host.close();
  });
});

describe("GuestPeerHandshake", () => {
  it("rejects host offers and surfaces connection failure", async () => {
    const answer = encodeLanInvite({
      v: 1,
      kind: "answer",
      code: "AB2C",
      type: "answer",
      sdp: "v=0\r\nanswer",
    });
    await expect(GuestPeerHandshake.fromOffer(answer, () => new FakePeer())).rejects.toThrow(
      /host offer/i,
    );
    const { hostFactory, guestFactory } = FakePeer.pair();
    const invite = await new HostPeerHandshake(hostFactory).createOfferInvite("AB2C");
    const guestPromise = GuestPeerHandshake.fromOffer(invite, guestFactory);
    const guestPeer = guestFactory() as import("./lanFakes.ts").FakePeer;
    guestPeer.failConnection();
    const guest = await guestPromise;
    await expect(guest.waitForChannel()).rejects.toThrow(/could not connect/i);
    guest.close();
  });

  it("returns the open channel from waitForChannel after the handshake", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const host = new HostPeerHandshake(hostFactory);
    const invite = await host.createOfferInvite("AB2C");
    const guest = await GuestPeerHandshake.fromOffer(invite, guestFactory);
    await host.acceptAnswer(guest.answer);
    const opened = await guest.waitForChannel();
    expect(opened.readyState).toBe("open");
    guest.close();
    host.close();
  });
});