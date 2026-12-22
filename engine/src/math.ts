export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export function vec(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function length(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

export function normalize(a: Vec3): Vec3 {
  const len = length(a) || 1;
  return scale(a, 1 / len);
}

export function distance(a: Vec3, b: Vec3): number {
  return length(sub(a, b));
}

export function centroid(points: Vec3[]): Vec3 {
  const sum = points.reduce((acc, point) => add(acc, point), vec(0, 0, 0));
  return scale(sum, 1 / points.length);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function vertexKey(v: Vec3): string {
  return `${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`;
}

export function edgeKey(a: Vec3, b: Vec3): string {
  const left = vertexKey(a);
  const right = vertexKey(b);
  return left < right ? `${left}|${right}` : `${right}|${left}`;
}

/** Rodrigues rotation of `point` around a unit `axis` by `angle` radians. */
export function rotateAround(point: Vec3, axis: Vec3, angle: number): Vec3 {
  const k = normalize(axis);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const term1 = scale(point, cos);
  const term2 = scale(cross(k, point), sin);
  const term3 = scale(k, dot(k, point) * (1 - cos));
  return add(add(term1, term2), term3);
}
