import { describe, expect, it } from "vitest";
import { createGame } from "../../../engine/src/index.ts";
import {
  MAX_LAN_MESSAGE_CHARS,
  decodeJson,
  encodeMessage,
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

  it("rejects oversized LAN payloads before parsing JSON", () => {
    expect(() => decodeJson("x".repeat(MAX_LAN_MESSAGE_CHARS + 1))).toThrow(/too large/);
  });

  it("normalizes room codes and rejects ambiguous characters", () => {
    expect(normalizeRoomCode(" ab2k ")).toBe("AB2K");
    expect(isRoomCode("AB2K")).toBe(true);
    expect(isRoomCode("ABIO")).toBe(false);
    expect(isRoomCode("AB1")).toBe(false);
  });
});
