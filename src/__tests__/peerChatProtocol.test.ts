import { describe, expect, it } from "vitest";
import {
  createPeerChatFrame,
  encodePeerChatFrame,
  parsePeerChatFrame,
} from "../match/peerChatProtocol.ts";

describe("peer chat protocol", () => {
  it("round-trips a chat frame", () => {
    const frame = createPeerChatFrame("Good luck");
    const parsed = parsePeerChatFrame(encodePeerChatFrame(frame));
    expect(parsed.text).toBe("Good luck");
    expect(parsed.type).toBe("chat");
    expect(parsed.v).toBe(1);
  });

  it("rejects empty and oversized text", () => {
    expect(() => createPeerChatFrame("   ")).toThrow(/length/i);
    expect(() => createPeerChatFrame("x".repeat(501))).toThrow(/length/i);
  });
});