import type { Command, GameState, PlayerId } from "../../engine/src/index.ts";

export type MatchMode = "simulation" | "lan" | "cpu";
export type SessionView = "lobby" | "play" | "waiting";

export type LanPresence = {
  role: "host" | "guest";
  seat: PlayerId;
  roomCode: string;
  joinUrls: string[];
  waiting: boolean;
  notice: string | null;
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
};

export type SessionSnapshot = {
  view: SessionView;
  match: LocalMatch | null;
  saved: LocalMatch[];
  lan: LanPresence | null;
  notice: string | null;
};
