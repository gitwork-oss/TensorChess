import { describe, expect, it } from "vitest";
import { pairChannels } from "../match/__tests__/lanFakes.ts";
import { PeerChatSession } from "../match/peerChat.ts";

describe("peer chat session", () => {
  it("sends and receives chat frames on an open channel", async () => {
    const { host, guest } = pairChannels();
    host.open();
    const guestTexts: string[] = [];
    const guestSession = await PeerChatSession.startPages(async () => guest, {
      onStatus: () => {},
      onMessage: (frame) => {
        guestTexts.push(frame.text);
      },
    });
    const hostSession = await PeerChatSession.startPages(async () => host, {
      onStatus: () => {},
      onMessage: () => {},
    });
    hostSession.send("Hello Hades");
    expect(guestTexts).toEqual(["Hello Hades"]);
    guestSession.close();
    hostSession.close();
  });
});