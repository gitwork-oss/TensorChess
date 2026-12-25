import type { ClientMessage, ServerMessage } from "../../net/src/index.ts";

export type PeerSignalSender = {
  send(message: ClientMessage): void;
};

export type PeerSignalHandler = (payload: string) => void;

export function isPeerSignalMessage(
  message: ServerMessage,
): message is Extract<ServerMessage, { type: "peerSignal" }> {
  return message.type === "peerSignal";
}

export class PeerSignalingBridge {
  private handler: PeerSignalHandler | null = null;
  private readonly sendMessage: PeerSignalSender["send"];
  private readonly pendingPayloads: string[] = [];
  private static readonly MAX_PENDING = 48;

  constructor(sendMessage: PeerSignalSender["send"]) {
    this.sendMessage = sendMessage;
  }

  onSignal(handler: PeerSignalHandler | null): void {
    this.handler = handler;
    if (!handler || this.pendingPayloads.length === 0) {
      return;
    }
    const payloads = [...this.pendingPayloads];
    this.pendingPayloads.length = 0;
    for (const payload of payloads) {
      handler(payload);
    }
  }

  deliver(message: ServerMessage): boolean {
    if (!isPeerSignalMessage(message)) {
      return false;
    }
    if (!this.handler) {
      if (this.pendingPayloads.length < PeerSignalingBridge.MAX_PENDING) {
        this.pendingPayloads.push(message.payload);
      }
      return true;
    }
    this.handler(message.payload);
    return true;
  }

  send(payload: string): void {
    this.sendMessage({ type: "peerSignal", payload });
  }
}