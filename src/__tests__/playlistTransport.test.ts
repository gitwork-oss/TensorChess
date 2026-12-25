import { describe, expect, it } from "vitest";
import {
  canGoBack,
  emptyPlaylistTransport,
  rememberBeforeLeave,
  stepBack,
  stepForward,
} from "../playlistTransport.ts";

describe("playlist transport", () => {
  it("starts with no back history", () => {
    const transport = emptyPlaylistTransport();
    expect(canGoBack(transport)).toBe(false);
    expect(stepBack(transport, "a").step).toBeNull();
  });

  it("records the current track before a fair leave and clears forward", () => {
    const transport = rememberBeforeLeave(
      { back: ["x"], forward: ["y"] },
      "current",
      true,
    );
    expect(transport.back).toEqual(["x", "current"]);
    expect(transport.forward).toEqual([]);
  });

  it("dedupes consecutive remember calls", () => {
    let transport = emptyPlaylistTransport();
    transport = rememberBeforeLeave(transport, "a", true);
    transport = rememberBeforeLeave(transport, "a", true);
    expect(transport.back).toEqual(["a"]);
  });

  it("steps back and queues redo on forward", () => {
    const transport = { back: ["a", "b"], forward: [] };
    const stepped = stepBack(transport, "c");
    expect(stepped.step).toEqual({ kind: "id", trackId: "b" });
    expect(stepped.transport.back).toEqual(["a"]);
    expect(stepped.transport.forward).toEqual(["c"]);
  });

  it("steps forward through redo without requesting a fair draw", () => {
    const transport = { back: ["a"], forward: ["c"] };
    const stepped = stepForward(transport, "b");
    expect(stepped.step).toEqual({ kind: "id", trackId: "c" });
    expect(stepped.transport.back).toEqual(["a", "b"]);
    expect(stepped.transport.forward).toEqual([]);
  });

  it("requests a fair draw when forward is empty", () => {
    const transport = { back: ["a"], forward: [] };
    const stepped = stepForward(transport, "b");
    expect(stepped.step).toEqual({ kind: "fair" });
    expect(stepped.transport).toEqual(transport);
  });
});