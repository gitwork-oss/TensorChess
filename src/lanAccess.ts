export function usesBrowserPeerRelay(hostname: string, baseUrl: string): boolean {
  const host = hostname.trim().toLowerCase();
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return host.endsWith("github.io") || base === "/TensorChess/";
}

export function lanNeedsLocalRelay(hostname: string, baseUrl: string): boolean {
  return usesBrowserPeerRelay(hostname, baseUrl);
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1";
}

export function pagesJoinUrl(origin: string, baseUrl: string): string {
  const trimmedOrigin = origin.trim().replace(/\/$/, "");
  if (trimmedOrigin.length === 0) {
    throw new Error("Pages join address is unavailable");
  }
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${trimmedOrigin}${base}`;
}

export function preferredLanJoinUrl(
  urls: string[],
  hostname: string,
  origin: string,
): string {
  if (!isLoopbackHost(hostname) && origin.trim().length > 0) {
    return origin;
  }
  const lanUrls = urls.filter(
    (url) => !url.includes("127.0.0.1") && !url.includes("localhost"),
  );
  const chosen = lanUrls[0] ?? urls[0];
  if (!chosen) {
    throw new Error("LAN join address is unavailable");
  }
  return chosen;
}
