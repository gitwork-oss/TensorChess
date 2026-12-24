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

type InterfaceReader = () => ReturnType<typeof networkInterfaces>;

export function collectLanAddresses(
  port: number,
  readInterfaces: InterfaceReader = networkInterfaces,
): LanAddress[] {
  const entries: LanAddress[] = [];
  const nets = readInterfaces();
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

export async function advertisedLanUrls(
  port: number,
  preferredRoute: (timeoutMs?: number) => Promise<string | null> = defaultRouteIPv4,
  collect: (port: number) => LanAddress[] = (value) => collectLanAddresses(value),
): Promise<string[]> {
  const preferred = await preferredRoute();
  return lanJoinUrls(collect(port), preferred, port);
}
