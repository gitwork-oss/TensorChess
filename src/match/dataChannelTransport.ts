import {
  decodeJson,
  encodeMessage,
  parseServerMessage,
  type ClientMessage,
  type ServerMessage,
} from "../../net/src/index.ts";
import type { LanTransport, LanTransportHandlers } from "./lanTransport.ts";

export type LanDataChannel = {
  readonly label?: string;
  readonly readyState: string;
  send(data: string): void;
  close(): void;
  addEventListener(type: "open" | "close" | "error", listener: () => void): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
};

export class DataChannelTransport implements LanTransport {
  private handlers: LanTransportHandlers | null = null;
  private channel: LanDataChannel | null = null;
  private connecting: Promise<void> | null = null;
  private readonly waitForChannel: () => Promise<LanDataChannel>;

  constructor(waitForChannel: () => Promise<LanDataChannel>) {
    this.waitForChannel = waitForChannel;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  connect(): Promise<void> {
    if (this.channel && this.channel.readyState === "open") {
      return Promise.resolve();
    }
    if (this.connecting) {
      return this.connecting;
    }
    this.connecting = this.waitForChannel()
      .then((channel) => {
        this.bind(channel);
      })
      .catch((error: unknown) => {
        this.connecting = null;
        throw error instanceof Error ? error : new Error("LAN data channel failed");
      });
    return this.connecting;
  }

  send(message: ClientMessage): void {
    if (!this.channel || this.channel.readyState !== "open") {
      throw new Error("LAN relay is not connected");
    }
    this.channel.send(encodeMessage(message));
  }

  close(): void {
    const channel = this.channel;
    this.channel = null;
    this.connecting = null;
    channel?.close();
  }

  private bind(channel: LanDataChannel): void {
    this.channel = channel;
    this.connecting = null;
    channel.addEventListener("message", (event) => {
      if (this.channel !== channel) {
        return;
      }
      try {
        const text = typeof event.data === "string" ? event.data : String(event.data);
        const message = parseServerMessage(decodeJson(text));
        this.handlers?.onMessage(message);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Invalid LAN message";
        this.handlers?.onMessage({ type: "error", message } satisfies ServerMessage);
      }
    });
    channel.addEventListener("close", () => {
      if (this.channel !== channel) {
        return;
      }
      this.channel = null;
      this.connecting = null;
      this.handlers?.onClose();
    });
  }
}

export function waitForChannelOpen(channel: LanDataChannel): Promise<LanDataChannel> {
  if (channel.readyState === "open") {
    return Promise.resolve(channel);
  }
  return new Promise((resolve, reject) => {
    const succeed = (): void => {
      resolve(channel);
    };
    const fail = (): void => {
      reject(new Error("LAN data channel failed"));
    };
    channel.addEventListener("open", succeed);
    channel.addEventListener("error", fail);
    channel.addEventListener("close", fail);
  });
}
