import { afterEach, describe, expect, it, vi } from "vitest";
import {
  containFitRect,
  knockOutNearBlack,
  loadStageSeal,
  paintStageBackdrop,
  stageSealUrl,
} from "../stageBackdrop.ts";

const SEAL_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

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

describe("knockOutNearBlack threshold", () => {
  it("rejects invalid thresholds", () => {
    expect(() => knockOutNearBlack(new Uint8ClampedArray(4), Number.NaN)).toThrow(/threshold/);
    expect(() => knockOutNearBlack(new Uint8ClampedArray(4), -1)).toThrow(/threshold/);
  });
});

describe("paintStageBackdrop", () => {
  it("draws the seal on a canvas", () => {
    function mockContext() {
      return {
        setTransform: vi.fn(),
        clearRect: vi.fn(),
        fillStyle: "",
        fillRect: vi.fn(),
        drawImage: vi.fn(),
        getImageData: vi.fn(() => ({
          data: new Uint8ClampedArray(16),
          width: 2,
          height: 2,
        })),
        putImageData: vi.fn(),
        globalAlpha: 1,
      };
    }
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => mockContext() as unknown as CanvasRenderingContext2D,
    );
    const target = document.createElement("canvas");
    const stamp = { width: 32, height: 32 } as HTMLCanvasElement;
    paintStageBackdrop(target, stamp, 200, 100, 1, 0.5);
    expect(target.width).toBe(200);
    expect(target.height).toBe(100);
    vi.restoreAllMocks();
  });

  it("rejects invalid viewport or opacity", () => {
    const canvas = document.createElement("canvas");
    const stamp = document.createElement("canvas");
    stamp.width = 1;
    stamp.height = 1;
    expect(() => paintStageBackdrop(canvas, stamp, 0, 10, 1)).toThrow(/viewport/);
    expect(() => paintStageBackdrop(canvas, stamp, 10, 10, 1, 2)).toThrow(/opacity/);
  });
});

describe("loadStageSeal", () => {
  const OriginalImage = globalThis.Image;

  afterEach(() => {
    globalThis.Image = OriginalImage;
  });

  it("resolves when the image loads", async () => {
    class LoadedImage extends OriginalImage {
      constructor() {
        super();
        queueMicrotask(() => {
          Object.defineProperty(this, "naturalWidth", { value: 4 });
          Object.defineProperty(this, "naturalHeight", { value: 4 });
          this.onload?.(new Event("load"));
        });
      }
    }
    globalThis.Image = LoadedImage as typeof Image;
    const image = await loadStageSeal(SEAL_PIXEL);
    expect(image.naturalWidth).toBe(4);
  });

  it("rejects seals with no pixels", async () => {
    class EmptyImage extends OriginalImage {
      constructor() {
        super();
        queueMicrotask(() => {
          Object.defineProperty(this, "naturalWidth", { value: 0 });
          Object.defineProperty(this, "naturalHeight", { value: 0 });
          this.onload?.(new Event("load"));
        });
      }
    }
    globalThis.Image = EmptyImage as typeof Image;
    await expect(loadStageSeal(SEAL_PIXEL)).rejects.toThrow(/no pixels/);
  });

  it("rejects broken image URLs", async () => {
    class BrokenImage extends OriginalImage {
      constructor() {
        super();
        queueMicrotask(() => {
          this.onerror?.(new Event("error"));
        });
      }
    }
    globalThis.Image = BrokenImage as typeof Image;
    await expect(loadStageSeal("https://example.invalid/seal.png")).rejects.toThrow(
      /failed to load/,
    );
  });
});
