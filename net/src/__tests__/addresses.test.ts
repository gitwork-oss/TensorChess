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

  it("scores 172.16-172.31 private addresses like other LAN ranges", () => {
    const classB: LanAddress[] = [
      { iface: "en1", address: "172.20.0.5", url: "http://172.20.0.5:8787" },
      { iface: "en1", address: "8.8.8.8", url: "http://8.8.8.8:8787" },
    ];
    const ordered = orderLanAddresses(classB, null);
    expect(ordered[0]?.address).toBe("172.20.0.5");
  });
});
