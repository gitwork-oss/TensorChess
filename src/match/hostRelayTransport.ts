import {
  LanRelay,
  decodeJson,
  encodeMessage,
  parseClientMessage,
  type ClientMessage,
  type ServerMessage,
} from "../../net/src/index.ts";
import type { LanTransport, LanTransportHandlers } from "./lanTransport.ts";

const HOST_ID = "host";
const GUEST_ID = "guest";

export class HostRelayTransport implements LanTransport {
  private readonly relay = new LanRelay();
  private handlers: LanTransportHandlers | null = null;
  private guestSend: ((payload: string) => void) | null = null;
  private open = false;

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  async connect(): Promise<void> {
    if (!this.handlers) {
      throw new Error("Host relay transport is missing handlers");
    }
    this.open = true;
  }

  send(message: ClientMessage): void {
    if (!this.open) {
      throw new Error("LAN relay is not connected");
    }
    this.deliver(this.relay.handle(HOST_ID, message));
  }

  close(): void {
    if (!this.open) {
      return;
    }
    this.open = false;
    const outbound = this.relay.leave(HOST_ID);
    this.deliver(outbound);
    this.guestSend = null;
    this.handlers?.onClose();
  }

  attachGuest(send: (payload: string) => void): void {
    if (!this.open) {
      throw new Error("LAN relay is not connected");
    }
    this.guestSend = send;
  }

  receiveFromGuest(payload: string): void {
    if (!this.open) {
      throw new Error("LAN relay is not connected");
    }
    if (!this.guestSend) {
      throw new Error("Guest channel is not attached");
    }
    try {
      const message = parseClientMessage(decodeJson(payload));
      this.deliver(this.relay.handle(GUEST_ID, message));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid LAN message";
      this.guestSend(encodeMessage({ type: "error", message }));
    }
  }

  guestLeft(): void {
    if (!this.open) {
      return;
    }
    this.guestSend = null;
    this.deliver(this.relay.leave(GUEST_ID));
  }

  private deliver(outbound: { clientId: string; message: ServerMessage }[]): void {
    for (const entry of outbound) {
      if (entry.clientId === HOST_ID) {
        this.handlers?.onMessage(entry.message);
        continue;
      }
      if (entry.clientId === GUEST_ID) {
        if (!this.guestSend) {
          throw new Error("Guest channel is not attached");
        }
        this.guestSend(encodeMessage(entry.message));
      }
    }
  }
}
