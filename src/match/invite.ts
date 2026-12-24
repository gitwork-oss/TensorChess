import { isRoomCode, normalizeRoomCode } from "../../net/src/index.ts";

export type LanInviteKind = "offer" | "answer";

export type LanInvite = {
  v: 1;
  kind: LanInviteKind;
  code: string;
  type: LanInviteKind;
  sdp: string;
};

const HASH_PREFIX = "lan=";
export const MAX_LAN_INVITE_CHARS = 65_536;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const binary = atob(`${padded}${pad}`);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeLanInvite(invite: LanInvite): string {
  if (invite.v !== 1) {
    throw new Error("Invite version is invalid");
  }
  if (invite.kind !== "offer" && invite.kind !== "answer") {
    throw new Error("Invite kind is invalid");
  }
  if (invite.type !== invite.kind) {
    throw new Error("Invite type must match its kind");
  }
  const code = normalizeRoomCode(invite.code);
  if (!isRoomCode(code)) {
    throw new Error("Invite room code is invalid");
  }
  if (invite.sdp.trim().length === 0) {
    throw new Error("Invite is missing a session description");
  }
  return toBase64Url(
    JSON.stringify({
      v: 1,
      kind: invite.kind,
      code,
      type: invite.type,
      sdp: invite.sdp,
    } satisfies LanInvite),
  );
}

export function decodeLanInvite(raw: string): LanInvite {
  const compact = raw.trim().replace(/\s+/g, "");
  if (compact.length === 0) {
    throw new Error("Invite is empty");
  }
  if (compact.length > MAX_LAN_INVITE_CHARS) {
    throw new Error("Invite is too large");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fromBase64Url(compact)) as unknown;
  } catch {
    throw new Error("Invite is invalid");
  }
  if (!isRecord(parsed)) {
    throw new Error("Invite is invalid");
  }
  if (parsed.v !== 1) {
    throw new Error("Invite version is invalid");
  }
  if (parsed.kind !== "offer" && parsed.kind !== "answer") {
    throw new Error("Invite kind is invalid");
  }
  if (parsed.type !== parsed.kind) {
    throw new Error("Invite type must match its kind");
  }
  if (typeof parsed.code !== "string" || typeof parsed.sdp !== "string") {
    throw new Error("Invite is invalid");
  }
  const code = normalizeRoomCode(parsed.code);
  if (!isRoomCode(code)) {
    throw new Error("Invite room code is invalid");
  }
  if (parsed.sdp.trim().length === 0) {
    throw new Error("Invite is missing a session description");
  }
  return {
    v: 1,
    kind: parsed.kind,
    code,
    type: parsed.kind,
    sdp: parsed.sdp,
  };
}

export function inviteFromLocationHash(hash: string): string | null {
  const trimmed = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!trimmed.startsWith(HASH_PREFIX)) {
    return null;
  }
  const value = trimmed.slice(HASH_PREFIX.length).trim();
  if (value.length === 0) {
    return null;
  }
  if (value.length > MAX_LAN_INVITE_CHARS) {
    return null;
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function inviteLink(pageUrl: string, invite: string): string {
  const base = pageUrl.trim();
  if (base.length === 0) {
    throw new Error("Invite link is missing a page URL");
  }
  const withoutHash = base.split("#")[0] ?? base;
  return `${withoutHash}#${HASH_PREFIX}${invite}`;
}
