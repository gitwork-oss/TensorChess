import { TUNING } from "../config/tuning.ts";
import { cellKey } from "../ids.ts";
import { distance } from "../math.ts";
import {
  DEFAULT_TOPOLOGY,
  TETRA_VERTICES,
  cellsOnFace,
  type Topology,
} from "../topology/tetrahedron.ts";
import type {
  Affect,
  CellId,
  GameState,
  Piece,
  PieceKind,
  PlayerId,
  PlayerState,
} from "../types.ts";
import { refreshScores } from "../pipeline/score.ts";

const BACK_RANK: PieceKind[] = [
  "rook",
  "knight",
  "bishop",
  "queen",
  "king",
  "bishop",
  "knight",
  "rook",
];

function startingAffect(): Affect {
  return {
    love: TUNING.love0,
    hate: TUNING.hate0,
    loyalty: TUNING.love0,
    jealousy: 0,
    respect: 70,
    fear: 10,
  };
}

function startingPlayer(id: PlayerId): PlayerState {
  return {
    id,
    cash: TUNING.startingCash,
    bankrupt: false,
    affect: startingAffect(),
    captures: 0,
    rentPaid: 0,
  };
}

function homeCells(topology: Topology, face: number, vertex: number): CellId[] {
  const target = TETRA_VERTICES[vertex];
  return cellsOnFace(topology, face)
    .slice()
    .sort((left, right) => distance(left.center, target) - distance(right.center, target))
    .map((cell) => ({ face: cell.face, index: cell.index }));
}

function placeArmy(
  owner: PlayerId,
  face: number,
  vertex: number,
  topology: Topology,
): Piece[] {
  const ordered = homeCells(topology, face, vertex);
  const back = ordered.slice(0, 8);
  const pawns = ordered.slice(8, 16);
  const pieces: Piece[] = [];

  back.forEach((cell, i) => {
    pieces.push({
      id: `${owner}-${BACK_RANK[i]}-${i}`,
      owner,
      kind: BACK_RANK[i],
      cell,
    });
  });

  pawns.forEach((cell, i) => {
    pieces.push({
      id: `${owner}-pawn-${i}`,
      owner,
      kind: "pawn",
      cell,
    });
  });

  return pieces;
}

export function createGame(topology: Topology = DEFAULT_TOPOLOGY): GameState {
  const ownership: Record<string, PlayerId | null> = {};
  for (const cell of topology.cells) {
    ownership[cell.id] = null;
  }

  const pieces = [
    ...placeArmy("white", 0, 1, topology),
    ...placeArmy("black", 1, 0, topology),
  ];

  const state: GameState = {
    turn: 1,
    ply: 0,
    current: "white",
    phase: "chess",
    pieces,
    ownership,
    players: {
      white: startingPlayer("white"),
      black: startingPlayer("black"),
    },
    events: [],
    lastMove: null,
    pendingBuy: null,
    winner: null,
    scores: { white: 0, black: 0 },
  };

  return refreshScores(applyPayday(state));
}

export function applyPayday(state: GameState): GameState {
  const owned = Object.values(state.ownership).filter((owner) => owner === state.current).length;
  const income = owned * TUNING.paydayPerCell;
  if (income === 0) {
    return state;
  }

  const player = state.players[state.current];
  return {
    ...state,
    players: {
      ...state.players,
      [state.current]: {
        ...player,
        cash: player.cash + income,
      },
    },
    events: [
      ...state.events,
      { t: state.ply, kind: "payday", value: income, player: state.current },
    ],
  };
}

export function pieceAt(state: GameState, cell: CellId): Piece | undefined {
  return state.pieces.find(
    (piece) => piece.cell.face === cell.face && piece.cell.index === cell.index,
  );
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function ownedKeys(state: GameState, player: PlayerId): string[] {
  return Object.entries(state.ownership)
    .filter(([, owner]) => owner === player)
    .map(([key]) => key);
}

export function cellOwnedBy(state: GameState, cell: CellId): PlayerId | null {
  return state.ownership[cellKey(cell)] ?? null;
}
