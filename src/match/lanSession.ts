import { COPY, type Command, type GameState, type PlayerId } from "../../engine/src/index.ts";
import type { ServerMessage } from "../../net/src/index.ts";
import type { LanTransport } from "./lanTransport.ts";
import type { LocalMatch, SessionSnapshot, SessionView } from "./types.ts";

type Listener = (snapshot: SessionSnapshot) => void;

function cleanName(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 24) : fallback;
}

function lanMatch(
  seats: Record<PlayerId, string>,
  state: GameState,
  history: Command[],
  roomCode: string,
): LocalMatch {
  const now = Date.now();
  return {
    id: `lan-${roomCode}`,
    mode: "lan",
    seats,
    state,
    history: [...history],
    createdAt: now,
    updatedAt: now,
  };
}

export class LanMatchSession {
  private readonly listeners = new Set<Listener>();
  private readonly transport: LanTransport;
  private view: SessionView = "lobby";
  private match: LocalMatch | null = null;
  private role: "host" | "guest" | null = null;
  private seat: PlayerId | null = null;
  private roomCode = "";
  private joinUrls: string[] = [];
  private notice: string | null = null;
  private playCountId: string | null = null;
  private readonly peerSignalListeners = new Set<(payload: string) => void>();
  private readonly peerSignalBuffer: string[] = [];
  private static readonly MAX_PEER_SIGNAL_BUFFER = 48;
  private pending:
    | { resolve: () => void; reject: (error: Error) => void }
    | null = null;

  constructor(transport: LanTransport) {
    this.transport = transport;
    this.transport.subscribe({
      onMessage: (message) => {
        this.onMessage(message);
      },
      onClose: () => {
        if (this.view === "lobby") {
          return;
        }
        this.reset(COPY.lobby.lanRelayClosed);
      },
    });
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  snapshot(): SessionSnapshot {
    return {
      view: this.view,
      match: this.match ? structuredClone(this.match) : null,
      saved: [],
      lan:
        this.role && this.seat
          ? {
              role: this.role,
              seat: this.seat,
              roomCode: this.roomCode,
              joinUrls: [...this.joinUrls],
              waiting: this.view === "waiting",
              notice: this.notice,
              playCountId: this.role === "host" ? this.playCountId : null,
            }
          : null,
      notice: this.notice,
    };
  }

  setJoinUrls(urls: string[]): void {
    this.joinUrls = [...urls];
    this.emit();
  }

  async host(name: string): Promise<void> {
    this.notice = null;
    await this.transport.connect();
    this.role = "host";
    this.seat = "white";
    const settled = this.waitForSettle();
    this.transport.send({ type: "create", name: cleanName(name, COPY.players.white) });
    await settled;
  }

  async join(code: string, name: string): Promise<void> {
    this.notice = null;
    await this.transport.connect();
    this.role = "guest";
    this.seat = "black";
    const settled = this.waitForSettle();
    this.transport.send({
      type: "join",
      code,
      name: cleanName(name, COPY.players.black),
    });
    await settled;
  }

  async dispatch(command: Command): Promise<void> {
    if (!this.match || this.view !== "play" || !this.seat) {
      throw new Error("No active LAN match");
    }
    if (this.match.state.current !== this.seat) {
      throw new Error("It is not this seat's turn");
    }
    const settled = this.waitForSettle();
    this.transport.send({ type: "command", command });
    await settled;
  }

  async leaveToLobby(): Promise<void> {
    try {
      this.transport.send({ type: "leave" });
    } catch {
      // The socket may already be closed after a peer left.
    }
    this.transport.close();
    this.reset(null);
  }

  clearNotice(): void {
    this.notice = null;
    this.emit();
  }

  onPeerSignal(listener: (payload: string) => void): () => void {
    this.peerSignalListeners.add(listener);
    if (this.peerSignalBuffer.length > 0) {
      const pending = [...this.peerSignalBuffer];
      this.peerSignalBuffer.length = 0;
      for (const payload of pending) {
        listener(payload);
      }
    }
    return () => {
      this.peerSignalListeners.delete(listener);
    };
  }

  sendPeerSignal(payload: string): void {
    this.transport.send({ type: "peerSignal", payload });
  }

  private waitForSettle(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
    });
  }

  private settle(): void {
    this.pending?.resolve();
    this.pending = null;
  }

  private fail(message: string): void {
    this.notice = message;
    this.pending?.reject(new Error(message));
    this.pending = null;
    this.emit();
  }

  private onMessage(message: ServerMessage): void {
    if (message.type === "created") {
      this.roomCode = message.code;
      this.match = lanMatch(message.seats, message.state, message.history, message.code);
      this.playCountId = crypto.randomUUID();
      this.view = "waiting";
      this.settle();
      this.emit();
      return;
    }
    if (message.type === "joined") {
      this.roomCode = message.code;
      this.match = lanMatch(message.seats, message.state, message.history, message.code);
      this.view = "play";
      this.settle();
      this.emit();
      return;
    }
    if (message.type === "ready") {
      this.match = lanMatch(message.seats, message.state, message.history, this.roomCode);
      if (this.role === "host" && message.history.length === 0) {
        this.playCountId = crypto.randomUUID();
      }
      this.view = "play";
      this.emit();
      return;
    }
    if (message.type === "state") {
      if (!this.match) {
        this.fail("LAN state arrived without a match");
        return;
      }
      this.match = {
        ...this.match,
        state: message.state,
        history: [...message.history],
        updatedAt: Date.now(),
      };
      this.view = "play";
      this.settle();
      this.emit();
      return;
    }
    if (message.type === "peerLeft") {
      this.transport.close();
      this.reset(COPY.lobby.peerLeft);
      return;
    }
    if (message.type === "peerSignal") {
      if (this.peerSignalListeners.size === 0) {
        if (this.peerSignalBuffer.length < LanMatchSession.MAX_PEER_SIGNAL_BUFFER) {
          this.peerSignalBuffer.push(message.payload);
        }
        return;
      }
      for (const listener of this.peerSignalListeners) {
        listener(message.payload);
      }
      return;
    }
    this.fail(message.message);
  }

  private reset(notice: string | null): void {
    this.view = "lobby";
    this.match = null;
    this.role = null;
    this.seat = null;
    this.roomCode = "";
    this.playCountId = null;
    this.peerSignalBuffer.length = 0;
    this.notice = notice;
    this.pending?.reject(new Error(notice ?? "LAN session ended"));
    this.pending = null;
    this.emit();
  }

  private emit(): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
