import { describe, expect, it } from "vitest";
import {
  containFitRect,
  knockOutNearBlack,
  stageSealUrl,
} from "../stageBackdrop.ts";

describe("contain fit", () => {
  it("centers a square seal on a landscape viewport", () => {
    expect(containFitRect(1280, 800, 1024, 1024)).toEqual({
      x: 240,
      y: 0,
      width: 800,
      height: 800,
    });
  });

  it("centers a square seal on a portrait viewport", () => {
    expect(containFitRect(390, 844, 1024, 1024)).toEqual({
      x: 0,
      y: 227,
      width: 390,
      height: 390,
    });
  });

  it("rejects invalid viewport or image sizes", () => {
    expect(() => containFitRect(0, 800, 1024, 1024)).toThrow(/positive finite/);
    expect(() => containFitRect(1280, Number.NaN, 1024, 1024)).toThrow(/positive finite/);
    expect(() => containFitRect(1280, 800, -1, 1024)).toThrow(/positive finite/);
  });
});

describe("black knock-out", () => {
  it("clears near-black pixels and keeps gold and circuit tones", () => {
    const data = new Uint8ClampedArray([
      0, 0, 0, 255,
      17, 17, 17, 255,
      201, 157, 73, 255,
    ]);
    knockOutNearBlack(data);
    expect(Array.from(data)).toEqual([
      0, 0, 0, 0,
      17, 17, 17, 255,
      201, 157, 73, 255,
    ]);
  });
});

describe("stage seal URL", () => {
  it("prefixes the GitHub Pages base path", () => {
    expect(stageSealUrl("/")).toBe("/stage-seal.png");
    expect(stageSealUrl("/TensorChess/")).toBe("/TensorChess/stage-seal.png");
  });

  it("rejects an empty base URL", () => {
    expect(() => stageSealUrl("")).toThrow(/base URL/);
  });
});
