import type {
  Affect,
  CellId,
  GameState,
  Piece,
  PieceKind,
  PlayerId,
  TurnPhase,
} from "../../engine/src/index.ts";
import type { LifeEvent, PlayerState } from "../../engine/src/types.ts";
import { parseCell } from "./cells.ts";

const PIECE_KINDS = new Set<PieceKind>([
  "king",
  "queen",
  "rook",
  "bishop",
  "knight",
  "pawn",
]);

const MAX_PIECES = 64;
const MAX_OWNERSHIP_KEYS = 512;
const MAX_EVENTS = 2000;
const MAX_PIECE_ID_CHARS = 64;
const MAX_EVENT_KIND_CHARS = 64;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(value: unknown, label: string, maxChars: number): string {
  if (typeof value !== "string") {
    throw new Error(`${label} must be a string`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error(`${label} must not be empty`);
  }
  if (trimmed.length > maxChars) {
    throw new Error(`${label} is too long`);
  }
  return value;
}

function readNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }
  return value;
}

function readNonNegativeInt(value: unknown, label: string): number {
  const number = readNumber(value, label);
  if (!Number.isInteger(number) || number < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }
  return number;
}

function parsePlayerId(value: unknown, label: string): PlayerId {
  if (value !== "white" && value !== "black") {
    throw new Error(`${label} must be white or black`);
  }
  return value;
}

function parseTurnPhase(value: unknown): TurnPhase {
  if (
    value !== "chess" &&
    value !== "buy" &&
    value !== "twist" &&
    value !== "ended"
  ) {
    throw new Error("state.phase is invalid");
  }
  return value;
}

function parseAffect(value: unknown, label: string): Affect {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  return {
    love: readNumber(value.love, `${label}.love`),
    hate: readNumber(value.hate, `${label}.hate`),
    loyalty: readNumber(value.loyalty, `${label}.loyalty`),
    jealousy: readNumber(value.jealousy, `${label}.jealousy`),
    respect: readNumber(value.respect, `${label}.respect`),
    fear: readNumber(value.fear, `${label}.fear`),
  };
}

function parsePlayerState(value: unknown, label: string, expectedId: PlayerId): PlayerState {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  const id = parsePlayerId(value.id, `${label}.id`);
  if (id !== expectedId) {
    throw new Error(`${label}.id must be ${expectedId}`);
  }
  return {
    id,
    cash: readNumber(value.cash, `${label}.cash`),
    bankrupt: (() => {
      if (typeof value.bankrupt !== "boolean") {
        throw new Error(`${label}.bankrupt must be a boolean`);
      }
      return value.bankrupt;
    })(),
    affect: parseAffect(value.affect, `${label}.affect`),
    captures: readNonNegativeInt(value.captures, `${label}.captures`),
    rentPaid: readNonNegativeInt(value.rentPaid, `${label}.rentPaid`),
  };
}

function parsePiece(value: unknown, label: string): Piece {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  const kind = readString(value.kind, `${label}.kind`, 16);
  if (!PIECE_KINDS.has(kind as PieceKind)) {
    throw new Error(`${label}.kind is invalid`);
  }
  return {
    id: readString(value.id, `${label}.id`, MAX_PIECE_ID_CHARS),
    owner: parsePlayerId(value.owner, `${label}.owner`),
    kind: kind as PieceKind,
    cell: parseCell(value.cell, `${label}.cell`),
  };
}

function parseOwnership(value: unknown): Record<string, PlayerId | null> {
  if (!isRecord(value)) {
    throw new Error("state.ownership must be an object");
  }
  const keys = Object.keys(value);
  if (keys.length > MAX_OWNERSHIP_KEYS) {
    throw new Error("state.ownership has too many keys");
  }
  const ownership: Record<string, PlayerId | null> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key.length === 0 || key.length > 64) {
      throw new Error("state.ownership key is invalid");
    }
    if (entry === null) {
      ownership[key] = null;
      continue;
    }
    ownership[key] = parsePlayerId(entry, `state.ownership.${key}`);
  }
  return ownership;
}

function parseLifeEvent(value: unknown, label: string): LifeEvent {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  return {
    t: readNonNegativeInt(value.t, `${label}.t`),
    kind: readString(value.kind, `${label}.kind`, MAX_EVENT_KIND_CHARS),
    value: readNumber(value.value, `${label}.value`),
    player: parsePlayerId(value.player, `${label}.player`),
  };
}

function parseLastMove(value: unknown): { from: CellId; to: CellId } | null {
  if (value === null) {
    return null;
  }
  if (!isRecord(value)) {
    throw new Error("state.lastMove must be null or an object");
  }
  return {
    from: parseCell(value.from, "state.lastMove.from"),
    to: parseCell(value.to, "state.lastMove.to"),
  };
}

function parseWinner(value: unknown): PlayerId | "draw" | null {
  if (value === null) {
    return null;
  }
  if (value === "draw") {
    return "draw";
  }
  return parsePlayerId(value, "state.winner");
}

function parseScores(value: unknown): Record<PlayerId, number> {
  if (!isRecord(value)) {
    throw new Error("state.scores must be an object");
  }
  return {
    white: readNumber(value.white, "state.scores.white"),
    black: readNumber(value.black, "state.scores.black"),
  };
}

export function parseGameState(value: unknown): GameState {
  if (!isRecord(value)) {
    throw new Error("state must be an object");
  }
  const turn = readNonNegativeInt(value.turn, "state.turn");
  const ply = readNonNegativeInt(value.ply, "state.ply");
  const current = parsePlayerId(value.current, "state.current");
  const phase = parseTurnPhase(value.phase);
  if (!Array.isArray(value.pieces)) {
    throw new Error("state.pieces must be an array");
  }
  if (value.pieces.length > MAX_PIECES) {
    throw new Error("state.pieces has too many entries");
  }
  const pieces = value.pieces.map((entry, index) =>
    parsePiece(entry, `state.pieces[${index}]`),
  );
  const ownership = parseOwnership(value.ownership);
  if (!isRecord(value.players)) {
    throw new Error("state.players must be an object");
  }
  const players: Record<PlayerId, PlayerState> = {
    white: parsePlayerState(value.players.white, "state.players.white", "white"),
    black: parsePlayerState(value.players.black, "state.players.black", "black"),
  };
  if (!Array.isArray(value.events)) {
    throw new Error("state.events must be an array");
  }
  if (value.events.length > MAX_EVENTS) {
    throw new Error("state.events has too many entries");
  }
  const events = value.events.map((entry, index) =>
    parseLifeEvent(entry, `state.events[${index}]`),
  );
  const lastMove = parseLastMove(value.lastMove);
  const pendingBuy =
    value.pendingBuy === null ? null : parseCell(value.pendingBuy, "state.pendingBuy");
  const winner = parseWinner(value.winner);
  const scores = parseScores(value.scores);
  return {
    turn,
    ply,
    current,
    phase,
    pieces,
    ownership,
    players,
    events,
    lastMove,
    pendingBuy,
    winner,
    scores,
  };
}