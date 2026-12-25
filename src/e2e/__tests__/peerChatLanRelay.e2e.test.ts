import { describe, expect, it } from "vitest";
import {
  LanRelay,
  type ClientMessage,
  type RelayClientId,
} from "../../../net/src/index.ts";
import { FakePeer } from "../../match/__tests__/lanFakes.ts";
import type { PeerFactory } from "../../match/webrtcPeer.ts";
import { LanMatchSession } from "../../match/lanSession.ts";
import type { LanTransport, LanTransportHandlers } from "../../match/lanTransport.ts";
import { PeerChatSession } from "../../match/peerChat.ts";
import { PeerSignalingBridge } from "../../match/peerSignaling.ts";

class LoopbackHub {
  readonly relay = new LanRelay();
  private readonly handlers = new Map<RelayClientId, LanTransportHandlers>();

  attach(clientId: RelayClientId, handlers: LanTransportHandlers): void {
    this.handlers.set(clientId, handlers);
  }

  receive(clientId: RelayClientId, message: ClientMessage): void {
    for (const entry of this.relay.handle(clientId, message)) {
      this.handlers.get(entry.clientId)?.onMessage(entry.message);
    }
  }
}

class LoopbackTransport implements LanTransport {
  private handlers: LanTransportHandlers | null = null;
  private open = false;
  private readonly hub: LoopbackHub;
  private readonly clientId: string;

  constructor(hub: LoopbackHub, clientId: string) {
    this.hub = hub;
    this.clientId = clientId;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  async connect(): Promise<void> {
    if (!this.handlers) {
      throw new Error("loopback transport is missing handlers");
    }
    this.hub.attach(this.clientId, this.handlers);
    this.open = true;
  }

  send(message: ClientMessage): void {
    if (!this.open) {
      throw new Error("LAN relay is not connected");
    }
    this.hub.receive(this.clientId, message);
  }

  close(): void {
    this.open = false;
  }
}

function wirePeerChat(
  lan: LanMatchSession,
  role: "host" | "guest",
  createPeer: PeerFactory,
  onRemoteText: (text: string) => void,
): PeerChatSession {
  const signaling = new PeerSignalingBridge((message) => {
    if (message.type !== "peerSignal") {
      throw new Error("peer signaling expected peerSignal");
    }
    lan.sendPeerSignal(message.payload);
  });
  const session = PeerChatSession.startLan({
    role,
    signaling,
    createPeer,
    handlers: {
      onStatus: () => {},
      onMessage: (frame) => {
        onRemoteText(frame.text);
      },
    },
  });
  lan.onPeerSignal((payload) => {
    signaling.deliver({ type: "peerSignal", payload });
  });
  return session;
}

describe("peer chat LAN relay e2e", () => {
  it("lets Hades send after the guest hello raced ahead of the host listener", async () => {
    const hub = new LoopbackHub();
    const hostLan = new LanMatchSession(new LoopbackTransport(hub, "host"));
    const guestLan = new LanMatchSession(new LoopbackTransport(hub, "guest"));
    await hostLan.host("Olympian");
    await guestLan.join(hostLan.snapshot().lan?.roomCode ?? "", "Hades");

    const { hostFactory, guestFactory } = FakePeer.pair();
    const hostLines: string[] = [];
    const guestLines: string[] = [];
    const guestChat = wirePeerChat(guestLan, "guest", guestFactory, (text) => {
      hostLines.push(text);
    });
    const hostChat = wirePeerChat(hostLan, "host", hostFactory, (text) => {
      guestLines.push(text);
    });

    for (let attempt = 0; attempt < 40 && guestLines.length === 0; attempt += 1) {
      await Promise.resolve();
      try {
        guestChat.send("From Hades");
      } catch {
        // wait for channel
      }
    }
    expect(guestLines).toContain("From Hades");

    for (let attempt = 0; attempt < 40 && hostLines.length === 0; attempt += 1) {
      await Promise.resolve();
      try {
        hostChat.send("From Olympian");
      } catch {
        // wait for channel
      }
    }
    expect(hostLines).toContain("From Olympian");

    guestChat.close();
    hostChat.close();
  });
});