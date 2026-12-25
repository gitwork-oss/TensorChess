import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import {
  MAX_LAN_MESSAGE_CHARS,
  MAX_PEER_SIGNAL_CHARS,
  decodeJson,
  encodeMessage,
  historyCommandErrorMessage,
  isRoomCode,
  normalizeRoomCode,
  parseClientMessage,
  parseCommand,
  parseServerMessage,
} from "../protocol.ts";

describe("LAN protocol", () => {
  it("round-trips create, join, and command messages", () => {
    const create = parseClientMessage(decodeJson(encodeMessage({ type: "create", name: "Ada" })));
    expect(create).toEqual({ type: "create", name: "Ada" });
    const join = parseClientMessage({ type: "join", code: "ab12", name: "Linus" });
    expect(join).toEqual({ type: "join", code: "ab12", name: "Linus" });
    const command = parseCommand({
      type: "MovePiece",
      from: { face: 0, index: 1 },
      to: { face: 0, index: 9 },
    });
    expect(command.type).toBe("MovePiece");
  });

  it("rejects unknown or incomplete messages", () => {
    expect(() => parseClientMessage({ type: "watch" })).toThrow(/unknown client message/);
    expect(() => parseCommand({ type: "MovePiece", from: { face: 0, index: 1 } })).toThrow(
      /command.to/,
    );
    expect(() => parseServerMessage({ type: "created", seat: "black" })).toThrow(/created.seat/);
    expect(() => parseServerMessage({ type: "state", state: { current: "white", phase: "chess" } })).toThrow(
      /state\.(pieces|players|turn)/,
    );
    expect(() =>
      parseServerMessage({
        type: "state",
        state: { current: "black", phase: "chess" },
        history: [],
      }),
    ).toThrow(/state\.(pieces|players|turn)/);
    expect(() =>
      parseServerMessage({
        type: "state",
        state: createGame(),
      }),
    ).toThrow(/history/);
  });

  it("round-trips a state broadcast with command history", () => {
    const state = createGame();
    const parsed = parseServerMessage({
      type: "state",
      state,
      history: [{ type: "SkipTwist" }],
    });
    expect(parsed).toEqual({
      type: "state",
      state,
      history: [{ type: "SkipTwist" }],
    });
  });

  it("formats history command errors", () => {
    expect(historyCommandErrorMessage(new Error("bad move"))).toBe("bad move");
    expect(historyCommandErrorMessage("bad move")).toBe("invalid command");
  });

  it("rejects oversized LAN payloads before parsing JSON", () => {
    expect(() => decodeJson("x".repeat(MAX_LAN_MESSAGE_CHARS + 1))).toThrow(/too large/);
  });

  it("normalizes room codes and rejects ambiguous characters", () => {
    expect(normalizeRoomCode(" ab2k ")).toBe("AB2K");
    expect(isRoomCode("AB2K")).toBe(true);
    expect(isRoomCode("ABIO")).toBe(false);
    expect(isRoomCode("AB1")).toBe(false);
    for (const char of "01IO") {
      expect(isRoomCode(`AB2${char}`)).toBe(false);
    }
  });

  it("parses every command type and rejects invalid commands", () => {
    expect(parseCommand({ type: "BuyCell", cell: { face: 0, index: 5 } })).toEqual({
      type: "BuyCell",
      cell: { face: 0, index: 5 },
    });
    for (const type of ["SkipBuy", "SkipTwist", "SkipChess"] as const) {
      expect(parseCommand({ type })).toEqual({ type });
    }
    expect(parseCommand({ type: "TwistVertex", vertex: 2, direction: -1 })).toEqual({
      type: "TwistVertex",
      vertex: 2,
      direction: -1,
    });
    expect(() => parseCommand(null)).toThrow(/command must be an object/);
    expect(() => parseCommand({ type: "Warp" })).toThrow(/unknown command type/);
    expect(() => parseCommand({ type: "TwistVertex", vertex: NaN, direction: 1 })).toThrow(
      /command\.vertex must be a finite number/,
    );
    expect(() => parseCommand({ type: "TwistVertex", vertex: 9, direction: 1 })).toThrow(
      /command\.vertex is out of range/,
    );
    expect(() => parseCommand({ type: "TwistVertex", vertex: 0, direction: 2 })).toThrow(
      /command\.direction must be 1 or -1/,
    );
  });

  it("parses client leave and rejects malformed client messages", () => {
    expect(parseClientMessage({ type: "leave" })).toEqual({ type: "leave" });
    expect(() => parseClientMessage(42)).toThrow(/client message must be an object/);
    expect(() => parseClientMessage({ type: "create" })).toThrow(/name must be a string/);
    expect(() => parseClientMessage({ type: "join", code: "ABCD" })).toThrow(/name must be a string/);
    expect(() => parseClientMessage({ type: "command" })).toThrow(/command must be an object/);
    expect(parseClientMessage({ type: "peerSignal", payload: "opaque-sdp" })).toEqual({
      type: "peerSignal",
      payload: "opaque-sdp",
    });
    expect(() => parseClientMessage({ type: "peerSignal", payload: "" })).toThrow(
      /payload must not be empty/,
    );
    expect(() =>
      parseClientMessage({ type: "peerSignal", payload: "x".repeat(MAX_PEER_SIGNAL_CHARS + 1) }),
    ).toThrow(/too large/);
  });

  it("parses created, joined, ready, error, and peerLeft server messages", () => {
    const state = createGame();
    const seats = { white: "Ada", black: "Hades" };
    const history = [{ type: "SkipChess" as const }];
    const created = parseServerMessage({
      type: "created",
      code: "ABCD",
      seat: "white",
      seats,
      state,
      history,
    });
    expect(created.type).toBe("created");
    const joined = parseServerMessage({
      type: "joined",
      code: "ABCD",
      seat: "black",
      seats,
      state,
      history,
    });
    expect(joined.type).toBe("joined");
    const ready = parseServerMessage({ type: "ready", seats, state, history });
    expect(ready.type).toBe("ready");
    expect(parseServerMessage({ type: "error", message: "nope" })).toEqual({
      type: "error",
      message: "nope",
    });
    expect(parseServerMessage({ type: "peerLeft" })).toEqual({ type: "peerLeft" });
    expect(parseServerMessage({ type: "peerSignal", payload: "ice-candidate" })).toEqual({
      type: "peerSignal",
      payload: "ice-candidate",
    });
    expect(() => parseServerMessage({ type: "peerLeft", seat: "white" })).not.toThrow();
  });

  it("rejects wrong seats and wraps history parse errors", () => {
    const state = createGame();
    expect(() =>
      parseServerMessage({
        type: "joined",
        code: "ABCD",
        seat: "white",
        seats: { white: "a", black: "b" },
        state,
        history: [],
      }),
    ).toThrow(/joined\.seat must be black/);
    expect(() =>
      parseServerMessage({
        type: "ready",
        seats: { white: "a", black: "b" },
        state,
        history: [{ type: "MovePiece" }],
      }),
    ).toThrow(/history\[0\]: command\.from/);
    expect(() => parseServerMessage({ type: "halt" })).toThrow(/unknown server message/);
    expect(() => parseServerMessage(null)).toThrow(/server message must be an object/);
    expect(() =>
      parseServerMessage({
        type: "error",
        message: 1,
      }),
    ).toThrow(/message must be a string/);
    expect(() =>
      parseServerMessage({
        type: "created",
        code: "ABCD",
        seat: "white",
        seats: null,
        state,
        history: [],
      }),
    ).toThrow(/seats must be an object/);
  });

});
