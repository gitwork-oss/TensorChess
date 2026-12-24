import { describe, expect, it } from "vitest";
import {
  lanNeedsLocalRelay,
  pagesJoinUrl,
  preferredLanJoinUrl,
  usesBrowserPeerRelay,
} from "../lanAccess.ts";

describe("lanAccess", () => {
  it("detects GitHub Pages and preview bases", () => {
    expect(usesBrowserPeerRelay("gitwork-oss.github.io", "/TensorChess/")).toBe(true);
    expect(usesBrowserPeerRelay("example.com", "/TensorChess/")).toBe(true);
    expect(usesBrowserPeerRelay("localhost", "/")).toBe(false);
    expect(lanNeedsLocalRelay("gitwork-oss.github.io", "/TensorChess/")).toBe(true);
  });

  it("builds a Pages join URL", () => {
    expect(pagesJoinUrl("https://gitwork-oss.github.io", "/TensorChess/")).toBe(
      "https://gitwork-oss.github.io/TensorChess/",
    );
    expect(() => pagesJoinUrl("", "/")).toThrow(/unavailable/);
  });

  it("prefers the current origin on non-loopback hosts", () => {
    expect(
      preferredLanJoinUrl(
        ["http://127.0.0.1:8787", "http://192.168.1.2:8787"],
        "192.168.1.2",
        "http://192.168.1.2:8787",
      ),
    ).toBe("http://192.168.1.2:8787");
  });

  it("picks the first non-loopback LAN URL on localhost", () => {
    expect(
      preferredLanJoinUrl(
        ["http://127.0.0.1:8787", "http://192.168.1.2:8787"],
        "localhost",
        "http://localhost:8787",
      ),
    ).toBe("http://192.168.1.2:8787");
    expect(() => preferredLanJoinUrl([], "localhost", "")).toThrow(/unavailable/);
  });
});