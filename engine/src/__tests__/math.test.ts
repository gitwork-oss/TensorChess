import { describe, expect, it } from "vitest";
import {
  add,
  centroid,
  clamp,
  cross,
  distance,
  dot,
  edgeKey,
  length,
  normalize,
  rotateAround,
  scale,
  sub,
  vec,
  vertexKey,
} from "../math.ts";

describe("math", () => {
  it("covers vector helpers", () => {
    const a = vec(1, 0, 0);
    const b = vec(0, 1, 0);
    expect(add(a, b)).toEqual(vec(1, 1, 0));
    expect(sub(b, a)).toEqual(vec(-1, 1, 0));
    expect(scale(a, 2)).toEqual(vec(2, 0, 0));
    expect(dot(a, b)).toBe(0);
    expect(cross(a, b)).toEqual(vec(0, 0, 1));
    expect(length(vec(3, 4, 0))).toBe(5);
    expect(normalize(vec(0, 0, 0))).toEqual(vec(0, 0, 0));
    expect(distance(vec(0, 0, 0), vec(3, 4, 0))).toBe(5);
    expect(centroid([vec(0, 0, 0), vec(2, 0, 0), vec(4, 0, 0)])).toEqual(vec(2, 0, 0));
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
    expect(vertexKey(vec(1, 2, 3))).toBe("1.000000,2.000000,3.000000");
    expect(edgeKey(vec(1, 0, 0), vec(0, 1, 0))).toBe(
      "0.000000,1.000000,0.000000|1.000000,0.000000,0.000000",
    );
    const axis = normalize(vec(0, 0, 1));
    const rotated = rotateAround(vec(1, 0, 0), axis, Math.PI / 2);
    expect(rotated.x).toBeCloseTo(0, 5);
    expect(rotated.y).toBeCloseTo(1, 5);
  });
});