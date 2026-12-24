import { TUNING } from "../config/tuning.ts";
import { cellKey } from "../ids.ts";
import { distance, rotateAround } from "../math.ts";
import type { GameState } from "../types.ts";
import {
  DEFAULT_TOPOLOGY,
  TETRA_VERTICES,
  assertVertex,
  facesIncidentTo,
  type Topology,
} from "./tetrahedron.ts";

export function permuteKey(map: Map<string, string>, key: string): string {
  return map.get(key) ?? key;
}

export function twistPermutation(
  vertex: number,
  direction: 1 | -1,
  topology: Topology = DEFAULT_TOPOLOGY,
): Map<string, string> {
  assertVertex(vertex);
  const axis = TETRA_VERTICES[vertex];
  const angle = TUNING.twistAngle * direction;
  const movingFaces = new Set(facesIncidentTo(vertex));
  const moving = topology.cells.filter((cell) => movingFaces.has(cell.face));
  const permutation = new Map<string, string>();

  for (const cell of topology.cells) {
    permutation.set(cell.id, cell.id);
  }

  for (const cell of moving) {
    const rotated = rotateAround(cell.center, axis, angle);
    let best = moving[0];
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of moving) {
      const d = distance(candidate.center, rotated);
      if (d < bestDistance) {
        best = candidate;
        bestDistance = d;
      }
    }
    permutation.set(cell.id, best.id);
  }

  return permutation;
}

export function applyTwist(
  state: GameState,
  vertex: number,
  direction: 1 | -1,
  topology: Topology = DEFAULT_TOPOLOGY,
): GameState {
  const permutation = twistPermutation(vertex, direction, topology);
  const ownership: GameState["ownership"] = {};

  for (const cell of topology.cells) {
    ownership[cell.id] = null;
  }
  for (const [from, owner] of Object.entries(state.ownership)) {
    const to = permuteKey(permutation, from);
    ownership[to] = owner;
  }

  return {
    ...state,
    ownership,
    pieces: state.pieces.map((piece) => {
      const nextKey = permuteKey(permutation, cellKey(piece.cell));
      const next = topology.byKey.get(nextKey);
      if (!next) {
        throw new Error(`Twist landed on unknown cell ${nextKey}`);
      }
      return {
        ...piece,
        cell: { face: next.face, index: next.index },
      };
    }),
  };
}
