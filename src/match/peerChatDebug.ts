export type PeerChatDebugRole = "host" | "guest" | "pages";

export function peerChatDebugEnabled(): boolean {
  if (typeof import.meta !== "undefined" && import.meta.env?.MODE === "test") {
    return false;
  }
  if (typeof import.meta !== "undefined" && import.meta.env?.DEV) {
    return true;
  }
  if (typeof localStorage === "undefined") {
    return false;
  }
  return localStorage.getItem("tensorchess-peer-chat-debug") === "1";
}

export function peerChatLog(
  role: PeerChatDebugRole,
  step: string,
  detail?: Record<string, unknown>,
): void {
  if (!peerChatDebugEnabled()) {
    return;
  }
  const suffix = detail ? ` ${JSON.stringify(detail)}` : "";
  console.info(`[tensorchess-peer-chat] ${role} ${step}${suffix}`);
}

export function peerChatWarn(
  role: PeerChatDebugRole,
  step: string,
  detail?: Record<string, unknown>,
): void {
  if (!peerChatDebugEnabled()) {
    return;
  }
  const suffix = detail ? ` ${JSON.stringify(detail)}` : "";
  console.warn(`[tensorchess-peer-chat] ${role} ${step}${suffix}`);
}