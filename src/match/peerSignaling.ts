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

  constructor(sendMessage: PeerSignalSender["send"]) {
    this.sendMessage = sendMessage;
  }

  onSignal(handler: PeerSignalHandler | null): void {
    this.handler = handler;
  }

  deliver(message: ServerMessage): boolean {
    if (!isPeerSignalMessage(message)) {
      return false;
    }
    this.handler?.(message.payload);
    return true;
  }

  send(payload: string): void {
    this.sendMessage({ type: "peerSignal", payload });
  }
}