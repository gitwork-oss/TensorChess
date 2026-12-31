import type { Command, GameState, PlayerId } from "../../engine/src/index.ts";
import type { CpuDifficulty } from "../sim/cpuPolicy.ts";

export type MatchMode = "simulation" | "lan" | "cpu" | "tutorial";
export type SessionView = "lobby" | "play" | "waiting";

export type LanPresence = {
  role: "host" | "guest";
  seat: PlayerId;
  roomCode: string;
  joinUrls: string[];
  waiting: boolean;
  notice: string | null;
  playCountId: string | null;
};

export type LocalMatch = {
  id: string;
  mode: MatchMode;
  seats: Record<PlayerId, string>;
  state: GameState;
  history: Command[];
  createdAt: number;
  updatedAt: number;
  preferredFace?: number;
  humanSeat?: PlayerId;
  cpuDifficulty?: CpuDifficulty;
};

export type SessionSnapshot = {
  view: SessionView;
  match: LocalMatch | null;
  saved: LocalMatch[];
  lan: LanPresence | null;
  notice: string | null;
};
