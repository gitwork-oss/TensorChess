import type { CellId, Command, GameState, PlayerId } from "../../engine/src/index.ts";

export const LAN_SOCKET_PATH = "/lan";
export const LAN_INFO_PATH = "/lan-info";
export const ROOM_CODE_LENGTH = 4;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type ClientMessage =
  | { type: "create"; name: string }
  | { type: "join"; code: string; name: string }
  | { type: "command"; command: Command }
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
  | { type: "peerLeft" };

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

function readNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }
  return value;
}

function parseCell(value: unknown, label: string): CellId {
  if (!isRecord(value)) {
    throw new Error(`${label} must be a cell`);
  }
  const face = readNumber(value.face, `${label}.face`);
  const index = readNumber(value.index, `${label}.index`);
  if (!Number.isInteger(face) || face < 0 || face > 3) {
    throw new Error(`${label}.face is out of range`);
  }
  if (!Number.isInteger(index) || index < 0 || index > 63) {
    throw new Error(`${label}.index is out of range`);
  }
  return { face, index };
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

function parseGameState(value: unknown): GameState {
  if (!isRecord(value)) {
    throw new Error("state must be an object");
  }
  if (value.current !== "white" && value.current !== "black") {
    throw new Error("state.current is invalid");
  }
  if (
    value.phase !== "chess" &&
    value.phase !== "buy" &&
    value.phase !== "twist" &&
    value.phase !== "ended"
  ) {
    throw new Error("state.phase is invalid");
  }
  return value as GameState;
}

function parseHistory(value: unknown): Command[] {
  if (!Array.isArray(value)) {
    throw new Error("history must be an array");
  }
  return value.map((entry, index) => {
    try {
      return parseCommand(entry);
    } catch (error) {
      const message = error instanceof Error ? error.message : "invalid command";
      throw new Error(`history[${index}]: ${message}`);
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
  throw new Error(`unknown server message: ${type}`);
}

export function encodeMessage(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}

export function decodeJson(text: string): unknown {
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
