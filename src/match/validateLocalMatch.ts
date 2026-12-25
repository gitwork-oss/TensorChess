import { parseCommand, parseGameState } from "../../net/src/index.ts";
import { assertCpuDifficulty, type CpuDifficulty } from "../sim/cpuPolicy.ts";
import type { LocalMatch, MatchMode } from "./types.ts";
import type { PlayerId } from "../../engine/src/index.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readMode(value: unknown): MatchMode {
  if (value === "simulation" || value === "cpu" || value === "lan") {
    return value;
  }
  throw new Error("save.mode must be simulation or cpu");
}

function readSeats(value: unknown): Record<PlayerId, string> {
  if (!isRecord(value)) {
    throw new Error("save.seats must be an object");
  }
  const white = value.white;
  const black = value.black;
  if (typeof white !== "string" || white.trim() === "") {
    throw new Error("save.seats.white must be a string");
  }
  if (typeof black !== "string" || black.trim() === "") {
    throw new Error("save.seats.black must be a string");
  }
  return { white: white.trim(), black: black.trim() };
}

function readHistory(value: unknown): LocalMatch["history"] {
  if (!Array.isArray(value)) {
    throw new Error("save.history must be an array");
  }
  return value.map((entry, index) => {
    try {
      return parseCommand(entry);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "invalid command";
      throw new Error(`save.history[${index}]: ${detail}`);
    }
  });
}

export function parseLocalMatch(value: unknown): LocalMatch {
  if (!isRecord(value)) {
    throw new Error("save must be an object");
  }
  const id = value.id;
  if (typeof id !== "string" || id.trim() === "") {
    throw new Error("save.id must be a string");
  }
  const mode = readMode(value.mode);
  if (mode === "lan") {
    throw new Error("LAN saves cannot be resumed locally");
  }
  const createdAt = value.createdAt;
  const updatedAt = value.updatedAt;
  if (typeof createdAt !== "number" || !Number.isFinite(createdAt)) {
    throw new Error("save.createdAt must be a number");
  }
  if (typeof updatedAt !== "number" || !Number.isFinite(updatedAt)) {
    throw new Error("save.updatedAt must be a number");
  }
  const state = parseGameState(value.state);
  const seats = readSeats(value.seats);
  const history = readHistory(value.history);

  let humanSeat: PlayerId | undefined;
  if (value.humanSeat !== undefined) {
    if (value.humanSeat !== "white" && value.humanSeat !== "black") {
      throw new Error("save.humanSeat must be white or black");
    }
    humanSeat = value.humanSeat;
  }

  let cpuDifficulty: CpuDifficulty | undefined;
  if (value.cpuDifficulty !== undefined) {
    cpuDifficulty = assertCpuDifficulty(value.cpuDifficulty);
  }

  let preferredFace: number | undefined;
  if (value.preferredFace !== undefined) {
    const face = value.preferredFace;
    if (face !== 0 && face !== 1 && face !== 2 && face !== 3) {
      throw new Error("save.preferredFace must be a tetrahedron face");
    }
    preferredFace = face;
  }

  if (mode === "cpu") {
    if (humanSeat !== "white" && humanSeat !== "black") {
      throw new Error("VS CPU save is missing the human seat");
    }
  }

  return {
    id: id.trim(),
    mode,
    seats,
    state,
    history,
    createdAt,
    updatedAt,
    ...(humanSeat === undefined ? {} : { humanSeat }),
    ...(cpuDifficulty === undefined ? {} : { cpuDifficulty }),
    ...(preferredFace === undefined ? {} : { preferredFace }),
  };
}