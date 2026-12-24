import { FACE_COUNT, FACE_DIVISIONS, VERTEX_COUNT } from "../config/tuning.ts";
import { cellKey } from "../ids.ts";
import {
  add,
  centroid,
  cross,
  dot,
  edgeKey,
  normalize,
  scale,
  sub,
  vec,
  type Vec3,
} from "../math.ts";
import type { CellId, TopologyCell } from "../types.ts";

export const TETRA_VERTICES: Vec3[] = [
  vec(1, 1, 1),
  vec(1, -1, -1),
  vec(-1, 1, -1),
  vec(-1, -1, 1),
].map((vertex) => normalize(vertex));

export const FACE_VERTEX_INDEXES: Array<[number, number, number]> = [
  [1, 2, 3],
  [0, 3, 2],
  [0, 1, 3],
  [0, 2, 1],
];

function barycentricPoint(
  a: Vec3,
  b: Vec3,
  c: Vec3,
  n: number,
  i: number,
  j: number,
): Vec3 {
  const k = n - i - j;
  return scale(add(add(scale(a, k), scale(b, i)), scale(c, j)), 1 / n);
}

function orientFaceOutward(a: Vec3, b: Vec3, c: Vec3): [Vec3, Vec3, Vec3] {
  const normal = cross(sub(b, a), sub(c, a));
  if (dot(normal, a) < 0) {
    return [a, c, b];
  }
  return [a, b, c];
}

export function orientedFaceVertices(face: number): [Vec3, Vec3, Vec3] {
  const indexes = FACE_VERTEX_INDEXES[face];
  return orientFaceOutward(
    TETRA_VERTICES[indexes[0]],
    TETRA_VERTICES[indexes[1]],
    TETRA_VERTICES[indexes[2]],
  );
}

export function facesIncidentTo(vertex: number): number[] {
  return FACE_VERTEX_INDEXES.flatMap((indexes, face) =>
    indexes.includes(vertex) ? [face] : [],
  );
}

function buildCells(divisions: number): TopologyCell[] {
  const cells: TopologyCell[] = [];

  for (let face = 0; face < FACE_COUNT; face += 1) {
    const [a, b, c] = orientedFaceVertices(face);
    let index = 0;

    for (let i = 0; i < divisions; i += 1) {
      for (let j = 0; j < divisions - i; j += 1) {
        const upCorners: [Vec3, Vec3, Vec3] = [
          barycentricPoint(a, b, c, divisions, i, j),
          barycentricPoint(a, b, c, divisions, i + 1, j),
          barycentricPoint(a, b, c, divisions, i, j + 1),
        ];
        cells.push({
          face,
          index,
          id: cellKey({ face, index }),
          corners: upCorners,
          center: centroid(upCorners),
          up: true,
        });
        index += 1;

        if (i + j < divisions - 1) {
          const downCorners: [Vec3, Vec3, Vec3] = [
            barycentricPoint(a, b, c, divisions, i + 1, j),
            barycentricPoint(a, b, c, divisions, i + 1, j + 1),
            barycentricPoint(a, b, c, divisions, i, j + 1),
          ];
          cells.push({
            face,
            index,
            id: cellKey({ face, index }),
            corners: downCorners,
            center: centroid(downCorners),
            up: false,
          });
          index += 1;
        }
      }
    }
  }

  return cells;
}

export type Topology = {
  divisions: number;
  cells: TopologyCell[];
  byKey: Map<string, TopologyCell>;
  neighbors: Map<string, string[]>;
  vertexNeighbors: Map<string, string[]>;
};

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

export function bucketList(map: Map<string, string[]>, key: string): string[] {
  return map.get(key) ?? [];
}

export function createTopology(divisions = FACE_DIVISIONS): Topology {
  const cells = buildCells(divisions);
  const byKey = new Map(cells.map((cell) => [cell.id, cell]));
  const edgeMap = new Map<string, string[]>();
  const vertexMap = new Map<string, string[]>();

  for (const cell of cells) {
    const [a, b, c] = cell.corners;
    for (const edge of [edgeKey(a, b), edgeKey(b, c), edgeKey(c, a)]) {
      const list = bucketList(edgeMap, edge);
      list.push(cell.id);
      edgeMap.set(edge, list);
    }
    for (const corner of cell.corners) {
      const key = `${corner.x.toFixed(6)},${corner.y.toFixed(6)},${corner.z.toFixed(6)}`;
      const list = bucketList(vertexMap, key);
      list.push(cell.id);
      vertexMap.set(key, list);
    }
  }

  const neighbors = new Map<string, string[]>();
  const vertexNeighbors = new Map<string, string[]>();

  for (const cell of cells) {
    const edgeNeighbors: string[] = [];
    const [a, b, c] = cell.corners;
    for (const edge of [edgeKey(a, b), edgeKey(b, c), edgeKey(c, a)]) {
      for (const other of bucketList(edgeMap, edge)) {
        if (other !== cell.id) {
          edgeNeighbors.push(other);
        }
      }
    }
    neighbors.set(cell.id, unique(edgeNeighbors));

    const touching: string[] = [];
    for (const corner of cell.corners) {
      const key = `${corner.x.toFixed(6)},${corner.y.toFixed(6)},${corner.z.toFixed(6)}`;
      for (const other of bucketList(vertexMap, key)) {
        if (other !== cell.id) {
          touching.push(other);
        }
      }
    }
    vertexNeighbors.set(
      cell.id,
      unique(touching).filter((other) => !edgeNeighbors.includes(other)),
    );
  }

  return { divisions, cells, byKey, neighbors, vertexNeighbors };
}

export const DEFAULT_TOPOLOGY = createTopology();

export function getCell(topology: Topology, cell: CellId): TopologyCell {
  const found = topology.byKey.get(cellKey(cell));
  if (!found) {
    throw new Error(`Unknown cell ${cellKey(cell)}`);
  }
  return found;
}

export function neighborCells(topology: Topology, cell: CellId): TopologyCell[] {
  return (topology.neighbors.get(cellKey(cell)) ?? []).map((key) => {
    const found = topology.byKey.get(key);
    if (!found) {
      throw new Error(`Unknown neighbor ${key}`);
    }
    return found;
  });
}

export function vertexNeighborCells(topology: Topology, cell: CellId): TopologyCell[] {
  return (topology.vertexNeighbors.get(cellKey(cell)) ?? []).map((key) => {
    const found = topology.byKey.get(key);
    if (!found) {
      throw new Error(`Unknown vertex neighbor ${key}`);
    }
    return found;
  });
}

export function cellsOnFace(topology: Topology, face: number): TopologyCell[] {
  return topology.cells.filter((cell) => cell.face === face);
}

export function assertVertex(vertex: number): void {
  if (!Number.isInteger(vertex) || vertex < 0 || vertex >= VERTEX_COUNT) {
    throw new Error(`Invalid vertex ${vertex}`);
  }
}
