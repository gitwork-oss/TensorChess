export const PEER_CHAT_CHANNEL = "tensorchess-chat";
export const MAX_PEER_CHAT_TEXT_CHARS = 500;
const MAX_PEER_CHAT_FRAME_CHARS = 4096;

export type PeerChatFrame = {
  v: 1;
  type: "chat";
  id: string;
  text: string;
  at: number;
};

export function encodePeerChatFrame(frame: PeerChatFrame): string {
  return JSON.stringify(frame);
}

export function parsePeerChatFrame(raw: string): PeerChatFrame {
  if (raw.length > MAX_PEER_CHAT_FRAME_CHARS) {
    throw new Error("peer chat frame is too large");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("peer chat frame is not JSON");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("peer chat frame must be an object");
  }
  const record = parsed as Record<string, unknown>;
  if (record.v !== 1) {
    throw new Error("peer chat frame version is invalid");
  }
  if (record.type !== "chat") {
    throw new Error("peer chat frame type is invalid");
  }
  if (typeof record.id !== "string" || record.id.length === 0 || record.id.length > 64) {
    throw new Error("peer chat id is invalid");
  }
  if (typeof record.text !== "string") {
    throw new Error("peer chat text is invalid");
  }
  const text = record.text.trim();
  if (text.length === 0 || text.length > MAX_PEER_CHAT_TEXT_CHARS) {
    throw new Error("peer chat text length is invalid");
  }
  if (typeof record.at !== "number" || !Number.isFinite(record.at)) {
    throw new Error("peer chat time is invalid");
  }
  return { v: 1, type: "chat", id: record.id, text, at: record.at };
}

export function createPeerChatFrame(text: string): PeerChatFrame {
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_PEER_CHAT_TEXT_CHARS) {
    throw new Error("peer chat text length is invalid");
  }
  return {
    v: 1,
    type: "chat",
    id: crypto.randomUUID(),
    text: trimmed,
    at: Date.now(),
  };
}