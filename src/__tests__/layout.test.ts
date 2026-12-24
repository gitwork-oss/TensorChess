import { describe, expect, it } from "vitest";
import {
  COMPACT_LANDSCAPE_CAMERA_DISTANCE,
  COMPACT_PORTRAIT_CAMERA_DISTANCE,
  DESKTOP_CAMERA_DISTANCE,
  cameraDistanceForViewport,
  isCompactViewport,
  isMatchEndedPlay,
  ORACLE_GODS_SCROLL,
  ORACLE_GODS_SCROLL_REDUCED,
  playHint,
  scrollOracleGodsIntoView,
} from "../layout.ts";

describe("compact viewport", () => {
  it("treats phone widths and short landscape heights as compact", () => {
    expect(isCompactViewport(390, 844)).toBe(true);
    expect(isCompactViewport(844, 390)).toBe(true);
    expect(isCompactViewport(1280, 800)).toBe(false);
    expect(isCompactViewport(756, 470)).toBe(true);
  });

  it("treats tablet portrait as compact and keeps tablet landscape on desktop chrome", () => {
    expect(isCompactViewport(768, 1024)).toBe(true);
    expect(isCompactViewport(820, 1180)).toBe(true);
    expect(isCompactViewport(1024, 1366)).toBe(true);
    expect(isCompactViewport(1024, 768)).toBe(false);
    expect(isCompactViewport(1180, 820)).toBe(false);
  });

  it("rejects invalid viewport sizes", () => {
    expect(() => isCompactViewport(0, 844)).toThrow(/positive finite/);
    expect(() => isCompactViewport(390, Number.NaN)).toThrow(/positive finite/);
  });
});

describe("play hints", () => {
  it("uses tap and pinch copy on compact screens", () => {
    expect(playHint(true, false)).toMatch(/Tap a piece/);
    expect(playHint(true, false)).toMatch(/Pinch to zoom/);
    expect(playHint(true, true)).toMatch(/Pinch to zoom/);
  });

  it("keeps click and scroll copy on desktop", () => {
    expect(playHint(false, false)).toMatch(/Click a piece/);
    expect(playHint(false, false)).toMatch(/Scroll to zoom/);
    expect(playHint(false, true)).toMatch(/Scroll to zoom/);
  });

  it("uses tap and pinch copy on coarse pointers even when the viewport is wide", () => {
    expect(playHint(false, false, true)).toMatch(/Tap a piece/);
    expect(playHint(false, false, true)).toMatch(/Pinch to zoom/);
    expect(playHint(false, true, true)).toMatch(/Pinch to zoom/);
  });
});

describe("ended match play", () => {
  it("is true only while a contest is on the board and finished", () => {
    expect(isMatchEndedPlay("play", "ended")).toBe(true);
    expect(isMatchEndedPlay("play", "chess")).toBe(false);
    expect(isMatchEndedPlay("play", "buy")).toBe(false);
    expect(isMatchEndedPlay("play", "twist")).toBe(false);
    expect(isMatchEndedPlay("lobby", "ended")).toBe(false);
    expect(isMatchEndedPlay("waiting", "ended")).toBe(false);
    expect(isMatchEndedPlay("play", null)).toBe(false);
    expect(isMatchEndedPlay("play", undefined)).toBe(false);
  });
});

describe("oracle picker scroll", () => {
  it("scrolls the gods into view on compact screens", () => {
    const calls: ScrollIntoViewOptions[] = [];
    scrollOracleGodsIntoView(
      {
        scrollIntoView(options) {
          if (!options) {
            throw new Error("oracle scroll requires options");
          }
          calls.push(options);
        },
      },
      true,
    );
    expect(calls).toEqual([ORACLE_GODS_SCROLL]);
  });

  it("skips smooth scrolling when reduced motion is requested", () => {
    const calls: ScrollIntoViewOptions[] = [];
    scrollOracleGodsIntoView(
      {
        scrollIntoView(options) {
          if (!options) {
            throw new Error("oracle scroll requires options");
          }
          calls.push(options);
        },
      },
      true,
      true,
    );
    expect(calls).toEqual([ORACLE_GODS_SCROLL_REDUCED]);
  });

  it("leaves desktop lobby scroll unchanged", () => {
    let called = false;
    scrollOracleGodsIntoView(
      {
        scrollIntoView() {
          called = true;
        },
      },
      false,
    );
    expect(called).toBe(false);
  });
});

describe("camera distance", () => {
  it("pulls the tetrahedron back on compact portrait screens", () => {
    expect(cameraDistanceForViewport(390, 844)).toBe(COMPACT_PORTRAIT_CAMERA_DISTANCE);
    expect(cameraDistanceForViewport(768, 1024)).toBe(COMPACT_PORTRAIT_CAMERA_DISTANCE);
    expect(cameraDistanceForViewport(844, 390)).toBe(COMPACT_LANDSCAPE_CAMERA_DISTANCE);
    expect(cameraDistanceForViewport(1280, 800)).toBe(DESKTOP_CAMERA_DISTANCE);
    expect(cameraDistanceForViewport(1024, 768)).toBe(DESKTOP_CAMERA_DISTANCE);
    expect(DESKTOP_CAMERA_DISTANCE).toBeLessThan(COMPACT_LANDSCAPE_CAMERA_DISTANCE);
  });
});
