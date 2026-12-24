import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import { COPY } from "../../../engine/src/index.ts";
import type { ClientMessage } from "../../../net/src/index.ts";
import { LanMatchSession } from "../lanSession.ts";
import type { LanTransport, LanTransportHandlers } from "../lanTransport.ts";

class ScriptedTransport implements LanTransport {
  private handlers: LanTransportHandlers | null = null;
  private open = false;
  readonly sent: ClientMessage[] = [];

  subscribe(handlers: LanTransportHandlers): void {
    this.handlers = handlers;
  }

  async connect(): Promise<void> {
    this.open = true;
  }

  send(message: ClientMessage): void {
    if (!this.open) {
      throw new Error("closed");
    }
    this.sent.push(message);
    if (message.type === "create") {
      queueMicrotask(() => {
        this.push({
          type: "created",
          code: "ABCD",
          seat: "white",
          seats: { white: message.name, black: COPY.players.black },
          state: createGame(),
          history: [],
        });
      });
    }
    if (message.type === "join") {
      queueMicrotask(() => {
        this.push({
          type: "joined",
          code: message.code,
          seat: "black",
          seats: { white: "Ada", black: message.name },
          state: createGame(),
          history: [],
        });
      });
    }
  }

  close(): void {
    this.open = false;
    this.handlers?.onClose();
  }

  push(message: Parameters<LanTransportHandlers["onMessage"]>[0]): void {
    this.handlers?.onMessage(message);
  }
}

describe("LanMatchSession leave and error paths", () => {
  it("returns to lobby on leaveToLobby and ignores leave when the socket is gone", async () => {
    const transport = new ScriptedTransport();
    const session = new LanMatchSession(transport);
    await session.host("Ada");
    await session.leaveToLobby();
    expect(session.snapshot().view).toBe("lobby");
    expect(transport.sent.at(-1)).toEqual({ type: "leave" });
    transport.close();
    await session.leaveToLobby();
    expect(session.snapshot().view).toBe("lobby");
  });

  it("resets after peerLeft and surfaces server errors", async () => {
    const transport = new ScriptedTransport();
    const session = new LanMatchSession(transport);
    await session.host("Ada");
    transport.push({ type: "peerLeft" });
    expect(session.snapshot().view).toBe("lobby");
    expect(session.snapshot().notice).toBe(COPY.lobby.peerLeft);

    await session.join("ABCD", "Linus");
    transport.push({ type: "error", message: "seat taken" });
    expect(session.snapshot().notice).toBe("seat taken");
    session.clearNotice();
    expect(session.snapshot().notice).toBeNull();
  });

  it("resets when the relay closes during play", async () => {
    const transport = new ScriptedTransport();
    const session = new LanMatchSession(transport);
    await session.host("Ada");
    transport.push({
      type: "ready",
      seats: { white: "Ada", black: "Linus" },
      state: createGame(),
      history: [],
    });
    expect(session.snapshot().view).toBe("play");
    transport.close();
    expect(session.snapshot().notice).toBe(COPY.lobby.lanRelayClosed);
  });

  it("ignores relay close in the lobby and fails state without a match", async () => {
    const transport = new ScriptedTransport();
    const session = new LanMatchSession(transport);
    transport.close();
    expect(session.snapshot().view).toBe("lobby");
    transport.push({
      type: "state",
      state: createGame(),
      history: [],
    });
    expect(session.snapshot().notice).toMatch(/without a match/);
  });

  it("applies ready updates and rejects dispatch outside play", async () => {
    const transport = new ScriptedTransport();
    const session = new LanMatchSession(transport);
    await expect(session.dispatch({ type: "SkipTwist" })).rejects.toThrow(/No active/);
    await session.host("Ada");
    transport.push({
      type: "ready",
      seats: { white: "Ada", black: "Linus" },
      state: createGame(),
      history: [],
    });
    expect(session.snapshot().view).toBe("play");
    expect(session.snapshot().match?.seats.black).toBe("Linus");
    const unsub = session.subscribe(() => {});
    unsub();
  });
});