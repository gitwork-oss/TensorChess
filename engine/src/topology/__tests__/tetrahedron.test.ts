import { describe, expect, it } from "vitest";
import { CELL_COUNT, CELLS_PER_FACE } from "../../config/tuning.ts";
import { DEFAULT_TOPOLOGY, neighborCells } from "../tetrahedron.ts";
import { twistPermutation } from "../twist.ts";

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
});
