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
  it("locks one infinity loop to two 114 BPM bars", () => {
    expect(barDurationSec()).toBeCloseTo(480 / 114);
    expect(infinityThetaAt(0)).toBeCloseTo(0);
    expect(infinityThetaAt(barDurationSec())).toBeCloseTo(0);
    expect(infinityThetaAt(barDurationSec() / 2)).toBeCloseTo(Math.PI);
  });

  it("peaks the beat pulse on the downbeat", () => {
    expect(beatPulse(0)).toBeCloseTo(1);
    expect(beatPulse(0.2)).toBeLessThan(beatPulse(0));
  });
});
