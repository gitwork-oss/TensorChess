import { describe, expect, it } from "vitest";
import { FakePeer, pairChannels } from "../../match/__tests__/lanFakes.ts";
import { PeerChatSession } from "../../match/peerChat.ts";
import { PeerSignalingBridge } from "../../match/peerSignaling.ts";

function pairSignaling(): [PeerSignalingBridge, PeerSignalingBridge] {
  let guestBridge: PeerSignalingBridge | null = null;
  const hostBridge = new PeerSignalingBridge((message) => {
    if (message.type === "peerSignal" && guestBridge) {
      guestBridge.deliver({ type: "peerSignal", payload: message.payload });
    }
  });
  guestBridge = new PeerSignalingBridge((message) => {
    if (message.type === "peerSignal") {
      hostBridge.deliver({ type: "peerSignal", payload: message.payload });
    }
  });
  return [hostBridge, guestBridge];
}

describe("peer chat LAN e2e", () => {
  it("keeps Pages-style channels and LAN negotiation paths interchangeable", async () => {
    const { host, guest } = pairChannels();
    host.open();
    const pagesGuest: string[] = [];
    await PeerChatSession.startPages(async () => guest, {
      onStatus: () => {},
      onMessage: (frame) => {
        pagesGuest.push(frame.text);
      },
    });
    const pagesHost = await PeerChatSession.startPages(async () => host, {
      onStatus: () => {},
      onMessage: () => {},
    });
    pagesHost.send("Pages path");
    expect(pagesGuest).toEqual(["Pages path"]);
    pagesHost.close();
  });

  it("runs a full fake LAN peer chat session under e2e timeouts", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const [hostSignal, guestSignal] = pairSignaling();
    const guestLines: string[] = [];
    const hostSession = PeerChatSession.startLan({
      role: "host",
      signaling: hostSignal,
      createPeer: hostFactory,
      handlers: {
        onStatus: () => {},
        onMessage: () => {},
      },
    });
    const guestSession = PeerChatSession.startLan({
      role: "guest",
      signaling: guestSignal,
      createPeer: guestFactory,
      handlers: {
        onStatus: () => {},
        onMessage: (frame) => {
          guestLines.push(frame.text);
        },
      },
    });

    for (let attempt = 0; attempt < 40 && guestLines.length === 0; attempt += 1) {
      await Promise.resolve();
      try {
        hostSession.send("E2E hello");
      } catch {
        // wait for open
      }
    }
    expect(guestLines).toContain("E2E hello");
    guestSession.close();
    hostSession.close();
  });
});