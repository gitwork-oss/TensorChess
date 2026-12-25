import { describe, expect, it } from "vitest";
import { encodePeerSignal, parsePeerSignal } from "../match/peerSignalCodec.ts";

describe("peer signal codec", () => {
  it("round-trips hello sdp and ice envelopes", () => {
    expect(parsePeerSignal(encodePeerSignal({ v: 1, kind: "hello" }))).toEqual({ v: 1, kind: "hello" });
    const offer = encodePeerSignal({ v: 1, kind: "sdp", type: "offer", sdp: "v=0\r\n" });
    expect(parsePeerSignal(offer)).toEqual({
      v: 1,
      kind: "sdp",
      type: "offer",
      sdp: "v=0\r\n",
    });
    const ice = encodePeerSignal({
      v: 1,
      kind: "ice",
      candidate: "candidate:1",
      sdpMid: "0",
      sdpMLineIndex: 0,
    });
    expect(parsePeerSignal(ice).kind).toBe("ice");
  });
});