import type { ClientMessage } from "../../net/src/index.ts";
import { DataChannelTransport, waitForChannelOpen, type LanDataChannel } from "./dataChannelTransport.ts";
import { HostRelayTransport } from "./hostRelayTransport.ts";
import type { LanTransport, LanTransportHandlers } from "./lanTransport.ts";
import {
  GuestPeerHandshake,
  HostPeerHandshake,
  type PeerFactory,
  createBrowserPeer,
} from "./webrtcPeer.ts";

export class PagesLanBridge implements LanTransport {
  private handlers: LanTransportHandlers | null = null;
  private inner: LanTransport | null = null;
  private hostRelay: HostRelayTransport | null = null;
  private hostPeer: HostPeerHandshake | null = null;
  private guestPeer: GuestPeerHandshake | null = null;
  private readonly createPeer: PeerFactory;

  constructor(createPeer: PeerFactory = createBrowserPeer) {
    this.createPeer = createPeer;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
    this.inner?.subscribe(handlers);
  }

  async prepareHost(): Promise<void> {
    this.resetRooms();
    const relay = new HostRelayTransport();
    this.hostRelay = relay;
    this.inner = relay;
    this.bindInner();
  }

  async beginHostOffer(roomCode: string): Promise<string> {
    if (!this.hostRelay) {
      throw new Error("Pages host room is not ready");
    }
    const peer = new HostPeerHandshake(this.createPeer);
    this.hostPeer = peer;
    const invite = await peer.createOfferInvite(roomCode);
    const channel = peer.dataChannel();
    this.hostRelay.attachGuest((payload) => {
      if (channel.readyState !== "open") {
        throw new Error("Guest channel is not attached");
      }
      channel.send(payload);
    });
    channel.addEventListener("message", (event) => {
      const text = typeof event.data === "string" ? event.data : String(event.data);
      this.hostRelay?.receiveFromGuest(text);
    });
    channel.addEventListener("close", () => {
      this.hostRelay?.guestLeft();
    });
    return invite;
  }

  async acceptHostAnswer(raw: string): Promise<void> {
    if (!this.hostPeer) {
      throw new Error("Pages host offer is not ready");
    }
    await this.hostPeer.acceptAnswer(raw);
  }

  async prepareGuest(invite: string): Promise<{ answer: string; code: string }> {
    this.resetRooms();
    const guest = await GuestPeerHandshake.fromOffer(invite, this.createPeer);
    this.guestPeer = guest;
    this.inner = new DataChannelTransport(() => guest.waitForChannel());
    this.bindInner();
    return { answer: guest.answer, code: guest.code };
  }

  connect(): Promise<void> {
    if (!this.inner) {
      throw new Error("Pages contest is not prepared");
    }
    return this.inner.connect();
  }

  send(message: ClientMessage): void {
    if (!this.inner) {
      throw new Error("LAN relay is not connected");
    }
    this.inner.send(message);
  }

  close(): void {
    this.inner?.close();
    this.resetRooms();
  }

  async waitForChatChannel(): Promise<LanDataChannel> {
    if (this.hostPeer) {
      return waitForChannelOpen(this.hostPeer.chatDataChannel());
    }
    if (this.guestPeer) {
      return this.guestPeer.waitForChatChannel();
    }
    throw new Error("Pages chat channel is not ready");
  }

  private bindInner(): void {
    if (!this.inner || !this.handlers) {
      throw new Error("Pages contest transport is missing handlers");
    }
    this.inner.subscribe(this.handlers);
  }

  private resetRooms(): void {
    this.hostPeer?.close();
    this.guestPeer?.close();
    this.hostPeer = null;
    this.guestPeer = null;
    this.hostRelay = null;
    this.inner = null;
  }
}
