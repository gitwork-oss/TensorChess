import { describe, expect, it } from "vitest";
import {
  VOLUME_CEIL,
  VOLUME_FLOOR,
  barDurationSec,
  beatPulse,
  infinityThetaAt,
  sigmoid,
  volumeFromControl,
} from "../audioMath.ts";

describe("sigmoid volume", () => {
  it("clamps playback gain below device volume", () => {
    expect(volumeFromControl(0)).toBeCloseTo(VOLUME_FLOOR);
    expect(volumeFromControl(1)).toBeCloseTo(VOLUME_CEIL);
    expect(volumeFromControl(1)).toBeLessThan(1);
    expect(volumeFromControl(-2)).toBeCloseTo(VOLUME_FLOOR);
    expect(volumeFromControl(4)).toBeCloseTo(VOLUME_CEIL);
  });

  it("rises smoothly through the sigmoid", () => {
    expect(sigmoid(0)).toBeCloseTo(0.5);
    expect(volumeFromControl(0.25)).toBeLessThan(volumeFromControl(0.5));
    expect(volumeFromControl(0.5)).toBeLessThan(volumeFromControl(0.75));
  });
});

describe("song tempo", () => {
  it("locks one infinity loop to two bars of the current BPM", () => {
    expect(barDurationSec(114)).toBeCloseTo(480 / 114);
    expect(barDurationSec(93)).toBeCloseTo(480 / 93);
    expect(infinityThetaAt(0, 93)).toBeCloseTo(0);
    expect(infinityThetaAt(barDurationSec(93), 93)).toBeCloseTo(0);
    expect(infinityThetaAt(barDurationSec(93) / 2, 93)).toBeCloseTo(Math.PI);
  });

  it("peaks the beat pulse on the downbeat", () => {
    expect(beatPulse(0, 126)).toBeCloseTo(1);
    expect(beatPulse(0.2, 126)).toBeLessThan(beatPulse(0, 126));
  });

  it("rejects a missing tempo", () => {
    expect(() => barDurationSec(0)).toThrow(/invalid bpm/);
    expect(() => infinityThetaAt(1, Number.NaN)).toThrow(/invalid bpm/);
  });
});
