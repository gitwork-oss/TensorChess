import type { Command, GameState, PlayerId } from "../../engine/src/index.ts";
import { parseCell } from "./cells.ts";
import { parseGameState } from "./gameState.ts";

export const LAN_SOCKET_PATH = "/lan";
export const LAN_INFO_PATH = "/lan-info";
export const ROOM_CODE_LENGTH = 4;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MAX_LAN_MESSAGE_CHARS = 65_536;
export const MAX_PEER_SIGNAL_CHARS = 16_384;

export { parseCell } from "./cells.ts";

export type ClientMessage =
  | { type: "create"; name: string }
  | { type: "join"; code: string; name: string }
  | { type: "command"; command: Command }
  | { type: "peerSignal"; payload: string }
  | { type: "leave" };

export type ServerMessage =
  | {
      type: "created";
      code: string;
      seat: "white";
      seats: Record<PlayerId, string>;
      state: GameState;
      history: Command[];
    }
  | {
      type: "joined";
      code: string;
      seat: "black";
      seats: Record<PlayerId, string>;
      state: GameState;
      history: Command[];
    }
  | {
      type: "ready";
      seats: Record<PlayerId, string>;
      state: GameState;
      history: Command[];
    }
  | { type: "state"; state: GameState; history: Command[] }
  | { type: "error"; message: string }
  | { type: "peerLeft" }
  | { type: "peerSignal"; payload: string };

export type LanInfo = {
  urls: string[];
  port: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown, label: string): string {
  if (typeof value !== "string") {
    throw new Error(`${label} must be a string`);
  }
  return value;
}

export function readPeerSignalPayload(value: unknown): string {
  const payload = readString(value, "payload");
  if (payload.length === 0) {
    throw new Error("payload must not be empty");
  }
  if (payload.length > MAX_PEER_SIGNAL_CHARS) {
    throw new Error("peer signal payload is too large");
  }
  return payload;
}

function readNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }
  return value;
}

export function parseCommand(value: unknown): Command {
  if (!isRecord(value)) {
    throw new Error("command must be an object");
  }
  const type = readString(value.type, "command.type");
  if (type === "MovePiece") {
    return {
      type,
      from: parseCell(value.from, "command.from"),
      to: parseCell(value.to, "command.to"),
    };
  }
  if (type === "BuyCell") {
    return { type, cell: parseCell(value.cell, "command.cell") };
  }
  if (type === "SkipBuy" || type === "SkipTwist" || type === "SkipChess") {
    return { type };
  }
  if (type === "TwistVertex") {
    const vertex = readNumber(value.vertex, "command.vertex");
    const direction = readNumber(value.direction, "command.direction");
    if (!Number.isInteger(vertex) || vertex < 0 || vertex > 3) {
      throw new Error("command.vertex is out of range");
    }
    if (direction !== 1 && direction !== -1) {
      throw new Error("command.direction must be 1 or -1");
    }
    return { type, vertex, direction };
  }
  throw new Error(`unknown command type: ${type}`);
}

export function parseClientMessage(value: unknown): ClientMessage {
  if (!isRecord(value)) {
    throw new Error("client message must be an object");
  }
  const type = readString(value.type, "message.type");
  if (type === "create") {
    return { type, name: readString(value.name, "name") };
  }
  if (type === "join") {
    return {
      type,
      code: readString(value.code, "code"),
      name: readString(value.name, "name"),
    };
  }
  if (type === "command") {
    return { type, command: parseCommand(value.command) };
  }
  if (type === "peerSignal") {
    return { type, payload: readPeerSignalPayload(value.payload) };
  }
  if (type === "leave") {
    return { type };
  }
  throw new Error(`unknown client message: ${type}`);
}

function parseSeats(value: unknown): Record<PlayerId, string> {
  if (!isRecord(value)) {
    throw new Error("seats must be an object");
  }
  return {
    white: readString(value.white, "seats.white"),
    black: readString(value.black, "seats.black"),
  };
}

export function historyCommandErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "invalid command";
}

function parseHistory(value: unknown): Command[] {
  if (!Array.isArray(value)) {
    throw new Error("history must be an array");
  }
  return value.map((entry, index) => {
    try {
      return parseCommand(entry);
    } catch (error) {
      throw new Error(`history[${index}]: ${historyCommandErrorMessage(error)}`);
    }
  });
}

export function parseServerMessage(value: unknown): ServerMessage {
  if (!isRecord(value)) {
    throw new Error("server message must be an object");
  }
  const type = readString(value.type, "message.type");
  if (type === "created") {
    if (value.seat !== "white") {
      throw new Error("created.seat must be white");
    }
    return {
      type,
      code: readString(value.code, "code"),
      seat: "white",
      seats: parseSeats(value.seats),
      state: parseGameState(value.state),
      history: parseHistory(value.history),
    };
  }
  if (type === "joined") {
    if (value.seat !== "black") {
      throw new Error("joined.seat must be black");
    }
    return {
      type,
      code: readString(value.code, "code"),
      seat: "black",
      seats: parseSeats(value.seats),
      state: parseGameState(value.state),
      history: parseHistory(value.history),
    };
  }
  if (type === "ready") {
    return {
      type,
      seats: parseSeats(value.seats),
      state: parseGameState(value.state),
      history: parseHistory(value.history),
    };
  }
  if (type === "state") {
    return {
      type,
      state: parseGameState(value.state),
      history: parseHistory(value.history),
    };
  }
  if (type === "error") {
    return { type, message: readString(value.message, "message") };
  }
  if (type === "peerLeft") {
    return { type };
  }
  if (type === "peerSignal") {
    return { type, payload: readPeerSignalPayload(value.payload) };
  }
  throw new Error(`unknown server message: ${type}`);
}

export function encodeMessage(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}

export function decodeJson(text: string): unknown {
  if (text.length > MAX_LAN_MESSAGE_CHARS) {
    throw new Error("LAN message is too large");
  }
  return JSON.parse(text) as unknown;
}

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isRoomCode(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) {
    return false;
  }
  for (const char of code) {
    if (!ROOM_CODE_ALPHABET.includes(char)) {
      return false;
    }
  }
  return true;
}
