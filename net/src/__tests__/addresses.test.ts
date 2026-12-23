import { describe, expect, it } from "vitest";
import { lanJoinUrls, orderLanAddresses, type LanAddress } from "../addresses.ts";

const macAddresses: LanAddress[] = [
  { iface: "bridge0", address: "192.168.2.1", url: "http://192.168.2.1:8787" },
  { iface: "en0", address: "192.168.1.165", url: "http://192.168.1.165:8787" },
  { iface: "bridge100", address: "192.168.3.1", url: "http://192.168.3.1:8787" },
];

describe("LAN join addresses", () => {
  it("puts the default-route Wi-Fi address ahead of bridge interfaces", () => {
    const ordered = orderLanAddresses(macAddresses, "192.168.1.165");
    expect(ordered[0]?.url).toBe("http://192.168.1.165:8787");
    expect(lanJoinUrls(macAddresses, "192.168.1.165", 8787)).toEqual([
      "http://127.0.0.1:8787",
      "http://192.168.1.165:8787",
      "http://192.168.2.1:8787",
      "http://192.168.3.1:8787",
    ]);
  });

  it("still prefers a physical interface when the default route is unknown", () => {
    const ordered = orderLanAddresses(macAddresses, null);
    expect(ordered[0]?.iface).toBe("en0");
    expect(ordered[0]?.address).toBe("192.168.1.165");
  });
});
