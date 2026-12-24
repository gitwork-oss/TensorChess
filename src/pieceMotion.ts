import {
  DEFAULT_TOPOLOGY,
  cellKey,
  type CellId,
} from "../engine/src/index.ts";
import {
  add,
  cross,
  dot,
  length,
  normalize,
  scale,
  sub,
  vec,
  type Vec3,
} from "../engine/src/math.ts";

export const PIECE_SURFACE_OFFSET = 0.004;
export const PIECE_TRAVEL_LIFT = 0.08;
export const BOARD_GROUP_SCALE = 1.12;

export type PiecePose = {
  position: Vec3;
  normal: Vec3;
};

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error("progress must be a finite number");
  }
  return Math.min(1, Math.max(0, value));
}

export function easeInOut(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function cellNormal(cell: CellId): Vec3 {
  const topology = DEFAULT_TOPOLOGY.byKey.get(cellKey(cell));
  if (!topology) {
    throw new Error(`unknown cell ${cellKey(cell)}`);
  }
  const a = topology.corners[0];
  const b = topology.corners[1];
  const c = topology.corners[2];
  const normal = normalize(cross(sub(b, a), sub(c, a)));
  if (dot(normal, a) < 0) {
    return scale(normal, -1);
  }
  return normal;
}

export function cellPose(cell: CellId): PiecePose {
  const topology = DEFAULT_TOPOLOGY.byKey.get(cellKey(cell));
  if (!topology) {
    throw new Error(`unknown cell ${cellKey(cell)}`);
  }
  const normal = cellNormal(cell);
  return {
    position: add(topology.center, scale(normal, PIECE_SURFACE_OFFSET)),
    normal,
  };
}

function lerpVec(from: Vec3, to: Vec3, t: number): Vec3 {
  return add(from, scale(sub(to, from), t));
}

function nlerpNormal(from: Vec3, to: Vec3, t: number): Vec3 {
  const mixed = lerpVec(from, to, t);
  if (length(mixed) < 1e-8) {
    return from;
  }
  return normalize(mixed);
}

export function travelPose(from: PiecePose, to: PiecePose, t: number): PiecePose {
  const progress = easeInOut(t);
  const normal = nlerpNormal(from.normal, to.normal, progress);
  const along = lerpVec(from.position, to.position, progress);
  const lift = Math.sin(Math.PI * clamp01(t)) * PIECE_TRAVEL_LIFT;
  return {
    position: add(along, scale(normal, lift)),
    normal,
  };
}

export function worldFromBoard(local: Vec3): Vec3 {
  return scale(local, BOARD_GROUP_SCALE);
}

export function slerpDirection(from: Vec3, to: Vec3, t: number): Vec3 {
  const start = normalize(from);
  const end = normalize(to);
  const progress = clamp01(t);
  const cosine = Math.min(1, Math.max(-1, dot(start, end)));
  if (cosine > 0.9995) {
    return normalize(lerpVec(start, end, progress));
  }
  if (cosine < -0.9995) {
    const axis =
      Math.abs(start.x) < 0.9 ? normalize(cross(start, vec(1, 0, 0))) : normalize(cross(start, vec(0, 1, 0)));
    const halfway = {
      x: start.x * Math.cos(Math.PI * progress) + axis.x * Math.sin(Math.PI * progress),
      y: start.y * Math.cos(Math.PI * progress) + axis.y * Math.sin(Math.PI * progress),
      z: start.z * Math.cos(Math.PI * progress) + axis.z * Math.sin(Math.PI * progress),
    };
    if (progress <= 0.5) {
      return normalize(halfway);
    }
    return slerpDirection(axis, end, (progress - 0.5) * 2);
  }
  const omega = Math.acos(cosine);
  const sine = Math.sin(omega);
  const left = Math.sin((1 - progress) * omega) / sine;
  const right = Math.sin(progress * omega) / sine;
  return normalize(add(scale(start, left), scale(end, right)));
}

export function followCameraPosition(face: number, radius: number): Vec3 {
  if (!Number.isFinite(radius) || radius <= 0) {
    throw new Error("camera radius must be a positive finite number");
  }
  if (face !== 0 && face !== 1 && face !== 2 && face !== 3) {
    throw new Error(`unknown tetrahedron face: ${face}`);
  }
  const cell = DEFAULT_TOPOLOGY.cells.find((entry) => entry.face === face);
  if (!cell) {
    throw new Error(`face ${face} has no cells`);
  }
  return scale(cellNormal(cell), radius);
}

export function easeCameraPosition(from: Vec3, to: Vec3, t: number): Vec3 {
  const radius = length(from);
  if (radius <= 0) {
    throw new Error("camera position must be away from the origin");
  }
  const direction = slerpDirection(from, to, easeInOut(t));
  return scale(direction, radius);
}
