export type LanAddress = {
  iface: string;
  address: string;
  url: string;
};

const VIRTUAL_IFACE =
  /^(bridge|utun|awdl|llw|vmnet|vmenet|docker|veth|br-|tun|tap|gif|stf|anpi|ap\d)/i;

export function isVirtualLanInterface(iface: string): boolean {
  return VIRTUAL_IFACE.test(iface);
}

function addressScore(entry: LanAddress, preferredAddress: string | null): number {
  let score = 0;
  if (preferredAddress && entry.address === preferredAddress) {
    score += 100;
  }
  if (!isVirtualLanInterface(entry.iface)) {
    score += 20;
  }
  if (/^(en|eth|wlan|wl)/i.test(entry.iface)) {
    score += 10;
  }
  if (entry.address.startsWith("192.168.") || entry.address.startsWith("10.")) {
    score += 4;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(entry.address)) {
    score += 4;
  }
  return score;
}

export function orderLanAddresses(
  entries: LanAddress[],
  preferredAddress: string | null,
): LanAddress[] {
  return [...entries].sort((left, right) => {
    const delta = addressScore(right, preferredAddress) - addressScore(left, preferredAddress);
    if (delta !== 0) {
      return delta;
    }
    return left.address.localeCompare(right.address);
  });
}

export function lanJoinUrls(
  entries: LanAddress[],
  preferredAddress: string | null,
  port: number,
): string[] {
  const ordered = orderLanAddresses(entries, preferredAddress).map((entry) => entry.url);
  return [`http://127.0.0.1:${port}`, ...ordered];
}
