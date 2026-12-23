import { describe, expect, it } from "vitest";
import {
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
      /history/,
    );
  });

  it("round-trips a state broadcast with command history", () => {
    const parsed = parseServerMessage({
      type: "state",
      state: { current: "black", phase: "chess" },
      history: [{ type: "SkipTwist" }],
    });
    expect(parsed).toEqual({
      type: "state",
      state: { current: "black", phase: "chess" },
      history: [{ type: "SkipTwist" }],
    });
  });

  it("normalizes room codes and rejects ambiguous characters", () => {
    expect(normalizeRoomCode(" ab2k ")).toBe("AB2K");
    expect(isRoomCode("AB2K")).toBe(true);
    expect(isRoomCode("ABIO")).toBe(false);
    expect(isRoomCode("AB1")).toBe(false);
  });
});
