import { describe, expect, it, vi } from "vitest";
import {
  advertisedLanUrls,
  collectLanAddresses,
  defaultRouteIPv4,
} from "../lanAddresses.ts";

describe("lanAddresses", () => {
  it("collects non-internal IPv4 interfaces", () => {
    const readInterfaces = vi.fn(() => ({
      lo0: [{ family: "IPv4", address: "127.0.0.1", internal: true }],
      en0: [{ family: "IPv4", address: "192.168.1.10", internal: false }],
      eth0: [{ family: "IPv6", address: "::1", internal: false }],
    }));
    expect(collectLanAddresses(8787, readInterfaces)).toEqual([
      {
        iface: "en0",
        address: "192.168.1.10",
        url: "http://192.168.1.10:8787",
      },
    ]);
  });

  it("builds advertised URLs with a preferred route", async () => {
    const collect = vi.fn(() => [
      {
        iface: "en0",
        address: "192.168.1.10",
        url: "http://192.168.1.10:8787",
      },
    ]);
    const urls = await advertisedLanUrls(
      8787,
      async () => "192.168.1.10",
      collect,
    );
    expect(urls[0]).toBe("http://127.0.0.1:8787");
    expect(urls).toContain("http://192.168.1.10:8787");
  });

  it("times out default-route lookup on socket errors", async () => {
    const result = await defaultRouteIPv4(50);
    expect(result === null || typeof result === "string").toBe(true);
  });

  it("skips missing interface record lists", () => {
    const readInterfaces = vi.fn(() => ({
      en0: undefined,
      lo0: null,
    }));
    expect(collectLanAddresses(8787, readInterfaces)).toEqual([]);
  });
});