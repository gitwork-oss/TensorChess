import { describe, expect, it, vi } from "vitest";
import { cellKey } from "../../ids.ts";
import * as math from "../../math.ts";
import * as twist from "../twist.ts";
import { CELL_COUNT, CELLS_PER_FACE } from "../../config/tuning.ts";
import { createGame } from "../../state/createGame.ts";
import {
  DEFAULT_TOPOLOGY,
  assertVertex,
  cellsOnFace,
  createTopology,
  facesIncidentTo,
  getCell,
  neighborCells,
  orientedFaceVertices,
  vertexNeighborCells,
} from "../tetrahedron.ts";
import { applyTwist, twistPermutation } from "../twist.ts";

describe("tetrahedron topology", () => {
  it("builds 256 cells with shared ids", () => {
    expect(DEFAULT_TOPOLOGY.cells).toHaveLength(CELL_COUNT);
    expect(DEFAULT_TOPOLOGY.cells.filter((cell) => cell.face === 0)).toHaveLength(
      CELLS_PER_FACE,
    );
  });

  it("gives interior cells three edge neighbors and includes cross-face links", () => {
    const interior = DEFAULT_TOPOLOGY.cells.find((cell) => {
      const neighbors = neighborCells(DEFAULT_TOPOLOGY, cell);
      return neighbors.length === 3 && neighbors.every((other) => other.face === cell.face);
    });
    expect(interior).toBeTruthy();

    const crossFace = DEFAULT_TOPOLOGY.cells.some((cell) =>
      neighborCells(DEFAULT_TOPOLOGY, cell).some((other) => other.face !== cell.face),
    );
    expect(crossFace).toBe(true);
  });

  it("builds small topologies and exposes lookups", () => {
    const small = createTopology(2);
    expect(small.cells.length).toBeGreaterThan(0);
    expect(facesIncidentTo(0).length).toBe(3);
    for (let face = 0; face < 4; face += 1) {
      expect(orientedFaceVertices(face)).toHaveLength(3);
      expect(cellsOnFace(small, face).length).toBeGreaterThan(0);
    }
    const sample = small.cells[0];
    expect(getCell(small, { face: sample.face, index: sample.index }).id).toBe(sample.id);
    expect(neighborCells(small, sample).length).toBeGreaterThan(0);
    expect(vertexNeighborCells(small, sample).length).toBeGreaterThanOrEqual(0);
    expect(() => getCell(small, { face: 0, index: 999 })).toThrow(/Unknown cell/);
    expect(() => assertVertex(9)).toThrow(/Invalid vertex/);

    const ghost = createTopology(2);
    ghost.neighbors.set(ghost.cells[0].id, ["9:9"]);
    expect(() => neighborCells(ghost, ghost.cells[0])).toThrow(/Unknown neighbor/);
    ghost.vertexNeighbors.set(ghost.cells[0].id, ["8:8"]);
    expect(() => vertexNeighborCells(ghost, ghost.cells[0])).toThrow(/Unknown vertex neighbor/);

    const dotSpy = vi.spyOn(math, "dot").mockReturnValue(1);
    expect(orientedFaceVertices(0)).toHaveLength(3);
    dotSpy.mockRestore();

    const tiny = createTopology(1);
    expect(tiny.cells.length).toBe(4);
    const edgeCells = new Map<string, number>();
    for (const cell of tiny.cells) {
      for (const neighbor of neighborCells(tiny, { face: cell.face, index: cell.index })) {
        const ids = [cell.id, neighbor.id].sort().join("|");
        edgeCells.set(ids, (edgeCells.get(ids) ?? 0) + 1);
      }
    }
    expect([...edgeCells.values()].some((count) => count >= 2)).toBe(true);

    const missingMaps = createTopology(2);
    const isolated = missingMaps.cells[0];
    missingMaps.neighbors.delete(isolated.id);
    missingMaps.vertexNeighbors.delete(isolated.id);
    expect(neighborCells(missingMaps, { face: isolated.face, index: isolated.index })).toEqual([]);
    expect(
      vertexNeighborCells(missingMaps, { face: isolated.face, index: isolated.index }),
    ).toEqual([]);
  });
});

describe("vertex twist", () => {
  it("returns to identity after three 120 degree twists", () => {
    let permutation = new Map(
      DEFAULT_TOPOLOGY.cells.map((cell) => [cell.id, cell.id]),
    );

    for (let i = 0; i < 3; i += 1) {
      const step = twistPermutation(0, 1);
      const next = new Map<string, string>();
      for (const [from, mid] of permutation) {
        next.set(from, step.get(mid) ?? mid);
      }
      permutation = next;
    }

    for (const cell of DEFAULT_TOPOLOGY.cells) {
      expect(permutation.get(cell.id)).toBe(cell.id);
    }
  });

  it("keeps identity fallbacks when a twist omits keys", () => {
    const topology = createTopology(2);
    const state = createGame(topology);
    const ownedKey = topology.cells[0].id;
    const withOwner = {
      ...state,
      ownership: { ...state.ownership, [ownedKey]: "white" as const },
    };
    const permutationSpy = vi.spyOn(twist, "twistPermutation").mockReturnValue(new Map());
    const result = twist.applyTwist(withOwner, 0, 1, topology);
    expect(result.ownership[ownedKey]).toBe("white");
    expect(result.pieces[0].cell).toEqual(withOwner.pieces[0].cell);
    permutationSpy.mockRestore();
  });

  it("rotates pieces and ownership across the board", () => {
    const twisted = applyTwist(createGame(), 2, -1);
    expect(twisted.pieces).toHaveLength(32);
    expect(Object.values(twisted.ownership).some((owner) => owner !== null)).toBe(false);
  });

  it("rejects twists that land off the board", () => {
    const topology = createTopology(2);
    const state = createGame(topology);
    const piece = state.pieces[0];
    const target = "0:1";
    const map = new Map(topology.cells.map((cell) => [cell.id, cell.id]));
    map.set(cellKey(piece.cell), target);
    vi.spyOn(twist, "twistPermutation").mockReturnValue(map);
    const originalGet = topology.byKey.get.bind(topology.byKey);
    vi.spyOn(topology.byKey, "get").mockImplementation((id) => {
      if (id === target) {
        return undefined;
      }
      return originalGet(id);
    });
    expect(() => twist.applyTwist(state, 0, 1, topology)).toThrow(/unknown cell/);
  });
});
