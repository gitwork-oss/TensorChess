import {
  LAN_INFO_PATH,
  LAN_SOCKET_PATH,
  decodeJson,
  encodeMessage,
  parseServerMessage,
  type ClientMessage,
  type LanInfo,
  type ServerMessage,
} from "../../net/src/index.ts";

export type LanTransportHandlers = {
  onMessage: (message: ServerMessage) => void;
  onClose: () => void;
};

export type LanTransport = {
  connect(): Promise<void>;
  send(message: ClientMessage): void;
  close(): void;
  subscribe(handlers: LanTransportHandlers): void;
};

export type LanSocket = {
  readonly readyState: number;
  send(data: string): void;
  close(): void;
  addEventListener(type: "open" | "close" | "error", listener: () => void): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
};

const SOCKET_OPEN = 1;

export function lanSocketUrl(locationLike: Pick<Location, "protocol" | "host">): string {
  const protocol = locationLike.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${locationLike.host}${LAN_SOCKET_PATH}`;
}

export async function readLanInfo(
  fetchImpl: typeof fetch = fetch,
): Promise<LanInfo> {
  const response = await fetchImpl(LAN_INFO_PATH);
  if (!response.ok) {
    throw new Error("LAN relay info is unavailable");
  }
  const value = (await response.json()) as unknown;
  if (!value || typeof value !== "object") {
    throw new Error("LAN relay info is invalid");
  }
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.urls) || typeof record.port !== "number") {
    throw new Error("LAN relay info is invalid");
  }
  const urls = record.urls.map((entry) => {
    if (typeof entry !== "string" || entry.length === 0) {
      throw new Error("LAN relay info is invalid");
    }
    return entry;
  });
  return { urls, port: record.port };
}

export class BrowserLanTransport implements LanTransport {
  private socket: LanSocket | null = null;
  private handlers: LanTransportHandlers | null = null;
  private connecting: Promise<void> | null = null;
  private readonly url: string;
  private readonly createSocket: (url: string) => LanSocket;

  constructor(url: string, createSocket: (url: string) => LanSocket = (value) => new WebSocket(value)) {
    this.url = url;
    this.createSocket = createSocket;
  }

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  connect(): Promise<void> {
    if (this.socket && this.socket.readyState === SOCKET_OPEN) {
      return Promise.resolve();
    }
    if (this.connecting) {
      return this.connecting;
    }
    this.connecting = new Promise((resolve, reject) => {
      const socket = this.createSocket(this.url);
      this.socket = socket;
      let settled = false;
      const isCurrent = (): boolean => this.socket === socket;
      const succeed = (): void => {
        if (settled || !isCurrent()) {
          return;
        }
        settled = true;
        this.connecting = null;
        resolve();
      };
      const fail = (message: string): void => {
        if (settled) {
          return;
        }
        settled = true;
        if (isCurrent()) {
          this.socket = null;
          this.connecting = null;
        }
        reject(new Error(message));
      };
      socket.addEventListener("open", () => {
        succeed();
      });
      socket.addEventListener("error", () => {
        fail("Could not reach the LAN relay");
      });
      socket.addEventListener("message", (event) => {
        if (!isCurrent()) {
          return;
        }
        try {
          const text = typeof event.data === "string" ? event.data : String(event.data);
          const message = parseServerMessage(decodeJson(text));
          this.handlers?.onMessage(message);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Invalid LAN message";
          this.handlers?.onMessage({ type: "error", message });
        }
      });
      socket.addEventListener("close", () => {
        if (!isCurrent()) {
          return;
        }
        this.socket = null;
        this.connecting = null;
        this.handlers?.onClose();
        fail("Could not reach the LAN relay");
      });
    });
    return this.connecting;
  }

  send(message: ClientMessage): void {
    if (!this.socket || this.socket.readyState !== SOCKET_OPEN) {
      throw new Error("LAN relay is not connected");
    }
    this.socket.send(encodeMessage(message));
  }

  close(): void {
    const socket = this.socket;
    this.socket = null;
    this.connecting = null;
    socket?.close();
  }
}
