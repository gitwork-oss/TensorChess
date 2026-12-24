import { describe, expect, it } from "vitest";
import {
  decodeLanInvite,
  encodeLanInvite,
  inviteFromLocationHash,
  inviteLink,
} from "../invite.ts";

const offer = {
  v: 1 as const,
  kind: "offer" as const,
  code: "ab2c",
  type: "offer" as const,
  sdp: "v=0\r\noffer",
};

describe("LAN invites", () => {
  it("round-trips a host offer and normalizes the room code", () => {
    const encoded = encodeLanInvite(offer);
    expect(decodeLanInvite(` ${encoded} `)).toEqual({
      ...offer,
      code: "AB2C",
    });
  });

  it("rejects a truncated invite", () => {
    expect(() => decodeLanInvite("not-an-invite")).toThrow(/invalid/i);
  });

  it("reads an invite from a Pages hash and builds a join link", () => {
    const encoded = encodeLanInvite(offer);
    expect(inviteFromLocationHash(`#lan=${encoded}`)).toBe(encoded);
    expect(inviteLink("https://gitwork-oss.github.io/TensorChess/", encoded)).toBe(
      `https://gitwork-oss.github.io/TensorChess/#lan=${encoded}`,
    );
  });

  it("ignores malformed hash encoding", () => {
    expect(inviteFromLocationHash("#lan=%E0%A4%A")).toBeNull();
  });

  it("rejects invalid invite encoding input", () => {
    expect(() => encodeLanInvite({ ...offer, kind: "answer" as never })).toThrow(/kind/i);
    expect(() => inviteLink("", offer.sdp)).toThrow(/page URL/i);
    expect(inviteFromLocationHash("#lan=")).toBeNull();
    expect(inviteFromLocationHash("")).toBeNull();
  });
});
