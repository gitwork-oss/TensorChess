import { createSocket } from "node:dgram";
import { networkInterfaces } from "node:os";
import { lanJoinUrls, type LanAddress } from "../net/src/index.ts";

export function defaultRouteIPv4(timeoutMs = 400): Promise<string | null> {
  return new Promise((resolve) => {
    const socket = createSocket("udp4");
    let settled = false;
    const finish = (value: string | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolve(value);
    };
    const timer = setTimeout(() => {
      finish(null);
    }, timeoutMs);
    socket.once("error", () => {
      finish(null);
    });
    socket.connect(53, "1.1.1.1", () => {
      const address = socket.address();
      if (typeof address === "object" && address.address && address.address !== "0.0.0.0") {
        finish(address.address);
        return;
      }
      finish(null);
    });
  });
}

export function collectLanAddresses(port: number): LanAddress[] {
  const entries: LanAddress[] = [];
  const nets = networkInterfaces();
  for (const [iface, records] of Object.entries(nets)) {
    if (!records) {
      continue;
    }
    for (const record of records) {
      if (record.family !== "IPv4" || record.internal) {
        continue;
      }
      entries.push({
        iface,
        address: record.address,
        url: `http://${record.address}:${port}`,
      });
    }
  }
  return entries;
}

export async function advertisedLanUrls(port: number): Promise<string[]> {
  const preferred = await defaultRouteIPv4();
  return lanJoinUrls(collectLanAddresses(port), preferred, port);
}
