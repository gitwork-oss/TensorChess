import { describe, expect, it } from "vitest";
import { encodePeerSignal, parsePeerSignal } from "../match/peerSignalCodec.ts";

describe("peer signal codec", () => {
  it("round-trips sdp and ice envelopes", () => {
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