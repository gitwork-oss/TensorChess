import type { LanDataChannel } from "./dataChannelTransport.ts";
import { startLanPeerChatNegotiation } from "./lanPeerChatNegotiation.ts";
import {
  createPeerChatFrame,
  encodePeerChatFrame,
  parsePeerChatFrame,
  type PeerChatFrame,
} from "./peerChatProtocol.ts";
import type { PeerSignalingBridge } from "./peerSignaling.ts";
import type { PeerFactory } from "./webrtcPeer.ts";

export type PeerChatStatus = "connecting" | "open" | "closed" | "unavailable";

export type PeerChatHandlers = {
  onStatus: (status: PeerChatStatus) => void;
  onMessage: (frame: PeerChatFrame) => void;
};

export class PeerChatSession {
  private channel: LanDataChannel | null = null;
  private stopNegotiation: (() => void) | null = null;
  private closed = false;
  private readonly handlers: PeerChatHandlers;

  constructor(handlers: PeerChatHandlers) {
    this.handlers = handlers;
  }

  static startLan(options: {
    role: "host" | "guest";
    signaling: PeerSignalingBridge;
    createPeer?: PeerFactory;
    handlers: PeerChatHandlers;
  }): PeerChatSession {
    const session = new PeerChatSession(options.handlers);
    options.handlers.onStatus("connecting");
    session.stopNegotiation = startLanPeerChatNegotiation({
      role: options.role,
      signaling: options.signaling,
      createPeer: options.createPeer,
      onChannel: (channel) => {
        session.bindChannel(channel);
      },
      onFailed: () => {
        session.handlers.onStatus("unavailable");
      },
    });
    return session;
  }

  static async startPages(
    waitForChannel: () => Promise<LanDataChannel>,
    handlers: PeerChatHandlers,
  ): Promise<PeerChatSession> {
    const session = new PeerChatSession(handlers);
    handlers.onStatus("connecting");
    try {
      const channel = await waitForChannel();
      session.bindChannel(channel);
    } catch {
      handlers.onStatus("unavailable");
    }
    return session;
  }

  isReady(): boolean {
    return !this.closed && this.channel !== null && this.channel.readyState === "open";
  }

  send(text: string): void {
    const channel = this.channel;
    if (!this.isReady() || !channel) {
      throw new Error("Peer chat is not open");
    }
    const frame = createPeerChatFrame(text);
    channel.send(encodePeerChatFrame(frame));
  }

  close(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.stopNegotiation?.();
    this.stopNegotiation = null;
    this.channel?.close();
    this.channel = null;
    this.handlers.onStatus("closed");
  }

  private bindChannel(channel: LanDataChannel): void {
    if (this.closed) {
      return;
    }
    this.channel = channel;
    channel.addEventListener("message", (event) => {
      if (this.closed || this.channel !== channel) {
        return;
      }
      try {
        const raw = typeof event.data === "string" ? event.data : String(event.data);
        const frame = parsePeerChatFrame(raw);
        this.handlers.onMessage(frame);
      } catch {
        // Drop malformed chat frames.
      }
    });
    channel.addEventListener("close", () => {
      if (this.closed || this.channel !== channel) {
        return;
      }
      this.handlers.onStatus("unavailable");
    });
    if (channel.readyState === "open") {
      this.handlers.onStatus("open");
      return;
    }
    channel.addEventListener("open", () => {
      if (this.closed || this.channel !== channel) {
        return;
      }
      this.handlers.onStatus("open");
    });
  }
}