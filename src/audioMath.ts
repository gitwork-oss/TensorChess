export const COSMIC_SWIMMER_BPM = 114;
/** One infinity lap every two bars of the original 114 BPM mix. */
export const BEATS_PER_INFINITY_LOOP = 8;
export const BEATS_PER_PULSE = 2;
export const VOLUME_FLOOR = 0.05;
export const VOLUME_CEIL = 0.36;
export const DEFAULT_VOLUME_CONTROL = 0.42;
export const VOLUME_STORAGE_KEY = "tensorchess.bgm.volume";

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Map a 0..1 control through a sigmoid into a gain that never matches device volume. */
export function volumeFromControl(control: number): number {
  const t = clamp01(control);
  const curved = sigmoid((t - 0.5) * 10);
  const lo = sigmoid(-5);
  const hi = sigmoid(5);
  const unit = (curved - lo) / (hi - lo);
  return VOLUME_FLOOR + (VOLUME_CEIL - VOLUME_FLOOR) * unit;
}

export function beatsAt(timeSec: number, bpm = COSMIC_SWIMMER_BPM): number {
  return (Math.max(0, timeSec) * bpm) / 60;
}

export function infinityThetaAt(timeSec: number, bpm = COSMIC_SWIMMER_BPM): number {
  const loops = beatsAt(timeSec, bpm) / BEATS_PER_INFINITY_LOOP;
  return (loops - Math.floor(loops)) * Math.PI * 2;
}

export function beatPulse(timeSec: number, bpm = COSMIC_SWIMMER_BPM): number {
  const phase = (beatsAt(timeSec, bpm) / BEATS_PER_PULSE) % 1;
  return Math.exp(-phase * 5);
}

export function barDurationSec(bpm = COSMIC_SWIMMER_BPM): number {
  return (BEATS_PER_INFINITY_LOOP * 60) / bpm;
}
