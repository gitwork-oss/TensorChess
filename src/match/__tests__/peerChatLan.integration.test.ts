import { describe, expect, it } from "vitest";
import { FakePeer } from "./lanFakes.ts";
import { encodePeerSignal } from "../peerSignalCodec.ts";
import { PeerChatSession } from "../peerChat.ts";
import { PeerSignalingBridge } from "../peerSignaling.ts";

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

describe("peer chat LAN integration", () => {
  it("includes the chat channel when the guest hello was buffered before host negotiation", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const [hostSignal, guestSignal] = pairSignaling();
    const hello = encodePeerSignal({ v: 1, kind: "hello" });
    hostSignal.deliver({ type: "peerSignal", payload: hello });

    const guestLines: string[] = [];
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
    const hostSession = PeerChatSession.startLan({
      role: "host",
      signaling: hostSignal,
      createPeer: hostFactory,
      handlers: { onStatus: () => {}, onMessage: () => {} },
    });
    void guestSession;

    for (let attempt = 0; attempt < 30 && guestLines.length === 0; attempt += 1) {
      await Promise.resolve();
      try {
        hostSession.send("Buffered hello path");
      } catch {
        // Channel may still be opening.
      }
    }
    expect(guestLines).toContain("Buffered hello path");
    hostSession.close();
  });

  it("negotiates a dedicated chat peer link and delivers frames both ways", async () => {
    const { hostFactory, guestFactory } = FakePeer.pair();
    const [hostSignal, guestSignal] = pairSignaling();
    const guestLines: string[] = [];
    const hostLines: string[] = [];

    const hostSession = PeerChatSession.startLan({
      role: "host",
      signaling: hostSignal,
      createPeer: hostFactory,
      handlers: {
        onStatus: () => {},
        onMessage: (frame) => {
          hostLines.push(frame.text);
        },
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

    for (let attempt = 0; attempt < 30 && guestLines.length === 0; attempt += 1) {
      await Promise.resolve();
      try {
        hostSession.send("Kalimera");
      } catch {
        // Channel may still be opening.
      }
    }
    for (let attempt = 0; attempt < 30 && hostLines.length === 0; attempt += 1) {
      await Promise.resolve();
      try {
        guestSession.send("Kalispera");
      } catch {
        // Channel may still be opening.
      }
    }

    expect(guestLines).toContain("Kalimera");
    expect(hostLines).toContain("Kalispera");
    guestSession.close();
    hostSession.close();
  });

  it("forwards peerSignal only through the signaling bridge envelope", () => {
    const outbound: string[] = [];
    const bridge = new PeerSignalingBridge((message) => {
      if (message.type === "peerSignal") {
        outbound.push(message.payload);
      }
    });
    bridge.send('{"v":1,"kind":"sdp","type":"offer","sdp":"v=0"}');
    expect(outbound).toHaveLength(1);
    expect(outbound[0]).toContain("offer");
  });
});