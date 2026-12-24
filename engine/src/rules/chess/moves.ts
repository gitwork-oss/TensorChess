import { cellKey, sameCell } from "../../ids.ts";
import { sub } from "../../math.ts";
import { pieceAt } from "../../state/createGame.ts";
import {
  DEFAULT_TOPOLOGY,
  getCell,
  neighborCells,
  vertexNeighborCells,
  type Topology,
} from "../../topology/tetrahedron.ts";
import type { CellId, GameState, Piece, PieceKind } from "../../types.ts";

export type MoveGenerator = (
  state: GameState,
  piece: Piece,
  topology: Topology,
) => CellId[];

function occupiedByOwner(state: GameState, cell: CellId, owner: Piece["owner"]): boolean {
  const occupant = pieceAt(state, cell);
  return occupant?.owner === owner;
}

function canLand(state: GameState, cell: CellId, piece: Piece): boolean {
  return !occupiedByOwner(state, cell, piece.owner);
}

function stepCells(state: GameState, piece: Piece, cells: CellId[]): CellId[] {
  return cells.filter((cell) => canLand(state, cell, piece));
}

function slide(
  state: GameState,
  piece: Piece,
  topology: Topology,
  starts: CellId[],
  nextCells: (cell: CellId) => ReturnType<typeof neighborCells>,
): CellId[] {
  const origin = getCell(topology, piece.cell);
  const moves: CellId[] = [];

  for (const start of starts) {
    let prev = origin;
    let current = getCell(topology, start);
    const direction = sub(current.center, origin.center);
    const seen = new Set<string>([cellKey(origin)]);

    while (true) {
      const currentKey = cellKey(current);
      if (seen.has(currentKey)) {
        break;
      }
      seen.add(currentKey);

      const occupant = pieceAt(state, current);
      if (occupant?.owner === piece.owner) {
        break;
      }
      moves.push({ face: current.face, index: current.index });
      if (occupant && occupant.owner !== piece.owner) {
        break;
      }

      const options = nextCells(current).filter((cell) => !sameCell(cell, prev));
      if (options.length === 0) {
        break;
      }

      options.sort((left, right) => {
        const leftAlign =
          direction.x * (left.center.x - current.center.x) +
          direction.y * (left.center.y - current.center.y) +
          direction.z * (left.center.z - current.center.z);
        const rightAlign =
          direction.x * (right.center.x - current.center.x) +
          direction.y * (right.center.y - current.center.y) +
          direction.z * (right.center.z - current.center.z);
        return rightAlign - leftAlign;
      });

      prev = current;
      current = options[0];
    }
  }

  return moves;
}

export function depthAt(seen: Map<string, number>, key: string): number {
  return seen.get(key) ?? 0;
}

export function graphDistanceCells(
  topology: Topology,
  start: CellId,
  distanceTarget: number,
): CellId[] {
  const seen = new Map<string, number>([[cellKey(start), 0]]);
  const queue: CellId[] = [start];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) {
      break;
    }
    const depth = depthAt(seen, cellKey(current));
    if (depth >= distanceTarget) {
      continue;
    }
    for (const neighbor of neighborCells(topology, current)) {
      const key = cellKey(neighbor);
      if (seen.has(key)) {
        continue;
      }
      seen.set(key, depth + 1);
      queue.push(neighbor);
    }
  }

  return [...seen.entries()]
    .filter(([, depth]) => depth === distanceTarget)
    .map(([key]) => topology.byKey.get(key))
    .filter((cell): cell is NonNullable<typeof cell> => Boolean(cell))
    .map((cell) => ({ face: cell.face, index: cell.index }));
}

const kingMoves: MoveGenerator = (state, piece, topology) => {
  const edge = neighborCells(topology, piece.cell);
  const vertex = vertexNeighborCells(topology, piece.cell);
  return stepCells(state, piece, [...edge, ...vertex]);
};

const rookMoves: MoveGenerator = (state, piece, topology) =>
  slide(
    state,
    piece,
    topology,
    neighborCells(topology, piece.cell),
    (cell) => neighborCells(topology, cell),
  );

const bishopMoves: MoveGenerator = (state, piece, topology) =>
  slide(
    state,
    piece,
    topology,
    vertexNeighborCells(topology, piece.cell),
    (cell) => vertexNeighborCells(topology, cell),
  );

const queenMoves: MoveGenerator = (state, piece, topology) => [
  ...rookMoves(state, piece, topology),
  ...bishopMoves(state, piece, topology),
];

const knightMoves: MoveGenerator = (state, piece, topology) =>
  stepCells(state, piece, graphDistanceCells(topology, piece.cell, 2)).filter(
    (cell) => !neighborCells(topology, piece.cell).some((neighbor) => sameCell(neighbor, cell)),
  );

const pawnMoves: MoveGenerator = (state, piece, topology) =>
  neighborCells(topology, piece.cell)
    .filter((cell) => canLand(state, cell, piece))
    .map((cell) => ({ face: cell.face, index: cell.index }));

export const PIECE_STRATEGIES: Record<PieceKind, MoveGenerator> = {
  king: kingMoves,
  queen: queenMoves,
  rook: rookMoves,
  bishop: bishopMoves,
  knight: knightMoves,
  pawn: pawnMoves,
};

export function legalMovesFor(
  state: GameState,
  piece: Piece,
  topology: Topology = DEFAULT_TOPOLOGY,
): CellId[] {
  const generator = PIECE_STRATEGIES[piece.kind];
  const unique = new Map<string, CellId>();
  for (const cell of generator(state, piece, topology)) {
    unique.set(cellKey(cell), cell);
  }
  return [...unique.values()];
}

export function isLegalMove(
  state: GameState,
  from: CellId,
  to: CellId,
  topology: Topology = DEFAULT_TOPOLOGY,
): boolean {
  const piece = pieceAt(state, from);
  if (!piece || piece.owner !== state.current) {
    return false;
  }
  return legalMovesFor(state, piece, topology).some((cell) => sameCell(cell, to));
}
