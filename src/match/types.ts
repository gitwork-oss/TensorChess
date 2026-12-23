import type { Command, GameState, PlayerId } from "../../engine/src/index.ts";

export type MatchMode = "local-2p" | "simulation";
export type SessionView = "lobby" | "handoff" | "play";

export type LocalMatch = {
  id: string;
  mode: MatchMode;
  seats: Record<PlayerId, string>;
  state: GameState;
  history: Command[];
  createdAt: number;
  updatedAt: number;
  preferredFace?: number;
};

export type SessionSnapshot = {
  view: SessionView;
  match: LocalMatch | null;
  saved: LocalMatch[];
};
