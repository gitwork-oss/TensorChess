import { describe, expect, it } from "vitest";
import { createGame, legalMovesFor, pieceAt } from "../../engine/src/index.ts";
import { length } from "../../engine/src/math.ts";
import {
  PIECE_TRAVEL_LIFT,
  cellPose,
  easeCameraPosition,
  easeInOut,
  followCameraPosition,
  travelPose,
} from "../pieceMotion.ts";

describe("piece travel", () => {
  it("eases from rest to rest and lifts at mid-flight", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBe(0.5);

    const game = createGame();
    const pawn = game.pieces.find((piece) => piece.kind === "pawn" && piece.owner === "white");
    if (!pawn) {
      throw new Error("missing white pawn");
    }
    const moves = legalMovesFor(game, pawn);
    const destination = moves[0];
    if (!destination) {
      throw new Error("white pawn has no opening move");
    }
    const from = cellPose(pawn.cell);
    const to = cellPose(destination);
    const start = travelPose(from, to, 0);
    const mid = travelPose(from, to, 0.5);
    const end = travelPose(from, to, 1);

    expect(start.position).toEqual(from.position);
    expect(end.position).toEqual(to.position);
    expect(length({
      x: mid.position.x - (from.position.x + to.position.x) / 2,
      y: mid.position.y - (from.position.y + to.position.y) / 2,
      z: mid.position.z - (from.position.z + to.position.z) / 2,
    })).toBeGreaterThan(PIECE_TRAVEL_LIFT * 0.5);
  });

  it("rejects unknown cells and invalid progress", () => {
    expect(() => cellPose({ face: 9, index: 0 })).toThrow(/unknown cell/);
    expect(() => easeInOut(Number.NaN)).toThrow(/finite/);
  });
});

describe("camera follow pose", () => {
  it("places the camera on the destination face at the current radius", () => {
    const pose = followCameraPosition(0, 2.62);
    expect(length(pose)).toBeCloseTo(2.62, 5);
    const eased = easeCameraPosition({ x: 1.95, y: 1.52, z: 2.12 }, pose, 1);
    expect(length(eased)).toBeCloseTo(length({ x: 1.95, y: 1.52, z: 2.12 }), 5);
    expect(eased.x).toBeCloseTo(pose.x * (length({ x: 1.95, y: 1.52, z: 2.12 }) / 2.62), 5);
  });

  it("rejects a camera at the origin and an unknown face", () => {
    expect(() => followCameraPosition(4, 2)).toThrow(/unknown tetrahedron face/);
    expect(() => easeCameraPosition({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 0.5)).toThrow(
      /away from the origin/,
    );
  });
});

describe("opening occupancy", () => {
  it("keeps a known white pawn on its start cell", () => {
    const game = createGame();
    const pawn = game.pieces.find((piece) => piece.kind === "pawn" && piece.owner === "white");
    if (!pawn) {
      throw new Error("missing white pawn");
    }
    expect(pieceAt(game, pawn.cell)?.id).toBe(pawn.id);
  });
});
