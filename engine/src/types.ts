import type { LAYERS } from "./config/tuning.ts";
import type { Vec3 } from "./math.ts";

export type PlayerId = "white" | "black";
export type PieceKind = "king" | "queen" | "rook" | "bishop" | "knight" | "pawn";
export type LayerName = (typeof LAYERS)[number];
export type TurnPhase = "chess" | "buy" | "twist" | "ended";

export type CellId = {
  face: number;
  index: number;
};

export type TopologyCell = CellId & {
  id: string;
  corners: [Vec3, Vec3, Vec3];
  center: Vec3;
  up: boolean;
};

export type Piece = {
  id: string;
  owner: PlayerId;
  kind: PieceKind;
  cell: CellId;
};

export type Affect = {
  love: number;
  hate: number;
  loyalty: number;
  jealousy: number;
  respect: number;
  fear: number;
};

export type LifeEvent = {
  t: number;
  kind: string;
  value: number;
  player: PlayerId;
};

export type PlayerState = {
  id: PlayerId;
  cash: number;
  bankrupt: boolean;
  affect: Affect;
  captures: number;
  rentPaid: number;
};

export type GameState = {
  turn: number;
  ply: number;
  current: PlayerId;
  phase: TurnPhase;
  pieces: Piece[];
  ownership: Record<string, PlayerId | null>;
  players: Record<PlayerId, PlayerState>;
  events: LifeEvent[];
  lastMove: { from: CellId; to: CellId } | null;
  pendingBuy: CellId | null;
  winner: PlayerId | "draw" | null;
  scores: Record<PlayerId, number>;
};

export type MovePieceCommand = {
  type: "MovePiece";
  from: CellId;
  to: CellId;
};

export type BuyCellCommand = {
  type: "BuyCell";
  cell: CellId;
};

export type SkipBuyCommand = {
  type: "SkipBuy";
};

export type TwistVertexCommand = {
  type: "TwistVertex";
  vertex: number;
  direction: 1 | -1;
};

export type SkipTwistCommand = {
  type: "SkipTwist";
};

export type SkipChessCommand = {
  type: "SkipChess";
};

export type Command =
  | MovePieceCommand
  | BuyCellCommand
  | SkipBuyCommand
  | TwistVertexCommand
  | SkipTwistCommand
  | SkipChessCommand;

export type ScoreBreakdown = {
  coherence: [number, number, number, number];
  conflict: number;
  total: number;
};
