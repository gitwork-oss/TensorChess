import type { LanDataChannel } from "../dataChannelTransport.ts";
import type { PeerConnectionLike, PeerFactory } from "../webrtcPeer.ts";

export class FakeChannel implements LanDataChannel {
  label = "";
  readyState = "connecting";
  peer: FakeChannel | null = null;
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
    if (this.readyState !== "open") {
      throw new Error("fake channel is not open");
    }
    this.peer?.receive(data);
  }

  close(): void {
    if (this.readyState === "closed") {
      return;
    }
    this.readyState = "closed";
    this.emit("close");
    if (this.peer && this.peer.readyState !== "closed") {
      this.peer.readyState = "closed";
      this.peer.emit("close");
    }
  }

  fail(): void {
    if (this.readyState === "closed") {
      return;
    }
    this.readyState = "closed";
    this.emit("error");
  }

  open(): void {
    if (this.readyState === "open") {
      return;
    }
    this.readyState = "open";
    this.emit("open");
    const peer = this.peer;
    if (peer && peer.readyState !== "open") {
      peer.readyState = "open";
      peer.emit("open");
    }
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

export function pairChannels(): { host: FakeChannel; guest: FakeChannel } {
  const host = new FakeChannel();
  const guest = new FakeChannel();
  host.peer = guest;
  guest.peer = host;
  return { host, guest };
}

export class FakePeer implements PeerConnectionLike {
  iceGatheringState: string;
  connectionState = "connected";
  localDescription: { type: string; sdp: string } | null = null;
  private remotePeer: FakePeer | null = null;
  private pendingHostChannels: FakeChannel[] = [];
  private readonly listeners = new Map<string, Set<(...args: unknown[]) => void>>();

  constructor(iceGatheringState: string = "complete") {
    this.iceGatheringState = iceGatheringState;
  }

  static pair(hostIce: string = "complete", guestIce: string = "complete"): {
    hostFactory: PeerFactory;
    guestFactory: PeerFactory;
  } {
    const host = new FakePeer(hostIce);
    const guest = new FakePeer(guestIce);
    host.remotePeer = guest;
    guest.remotePeer = host;
    return {
      hostFactory: () => host,
      guestFactory: () => guest,
    };
  }

  addEventListener(
    type: "icegatheringstatechange" | "connectionstatechange" | "datachannel" | string,
    listener: ((event: { channel: LanDataChannel }) => void) | (() => void) | ((...args: unknown[]) => void),
  ): void {
    const bucket = this.listeners.get(type) ?? new Set();
    bucket.add(listener as (...args: unknown[]) => void);
    this.listeners.set(type, bucket);
  }

  createDataChannel(label: string): LanDataChannel {
    const channel = new FakeChannel();
    channel.label = label;
    this.pendingHostChannels.push(channel);
    return channel;
  }

  async createOffer(): Promise<{ type: string; sdp?: string }> {
    return { type: "offer", sdp: "v=0\r\nfake-offer" };
  }

  async createAnswer(): Promise<{ type: string; sdp?: string }> {
    return { type: "answer", sdp: "v=0\r\nfake-answer" };
  }

  async setLocalDescription(description: { type: string; sdp?: string }): Promise<void> {
    this.localDescription = {
      type: description.type,
      sdp: description.sdp ?? "",
    };
    if (description.type === "answer" && this.remotePeer) {
      queueMicrotask(() => {
        for (const hostChannel of this.remotePeer!.pendingHostChannels) {
          hostChannel.open();
        }
      });
    }
  }

  async setRemoteDescription(description: { type: string; sdp: string }): Promise<void> {
    if (description.type === "offer" && this.remotePeer) {
      for (const hostChannel of this.remotePeer.pendingHostChannels) {
        const guestChannel = new FakeChannel();
        guestChannel.label = hostChannel.label;
        hostChannel.peer = guestChannel;
        guestChannel.peer = hostChannel;
        queueMicrotask(() => {
          for (const listener of this.listeners.get("datachannel") ?? []) {
            (listener as (event: { channel: LanDataChannel }) => void)({ channel: guestChannel });
          }
        });
      }
    }
    if (description.type === "answer") {
      queueMicrotask(() => {
        for (const hostChannel of this.pendingHostChannels) {
          hostChannel.open();
        }
      });
    }
  }

  close(): void {
    for (const hostChannel of this.pendingHostChannels) {
      hostChannel.close();
    }
    this.pendingHostChannels = [];
    this.connectionState = "closed";
  }

  completeIceGathering(): void {
    this.iceGatheringState = "complete";
    for (const listener of this.listeners.get("icegatheringstatechange") ?? []) {
      (listener as () => void)();
    }
  }

  failConnection(): void {
    this.connectionState = "failed";
    for (const listener of this.listeners.get("connectionstatechange") ?? []) {
      (listener as () => void)();
    }
  }
}