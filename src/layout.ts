export const COMPACT_MAX_WIDTH = 720;
export const COMPACT_MAX_HEIGHT = 520;

export const DESKTOP_CAMERA_DISTANCE = 2.62;
export const COMPACT_LANDSCAPE_CAMERA_DISTANCE = 3.55;
export const COMPACT_PORTRAIT_CAMERA_DISTANCE = 4.15;

export function isCompactViewport(width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("viewport size must be a positive finite number");
  }
  return width <= COMPACT_MAX_WIDTH || height <= COMPACT_MAX_HEIGHT;
}

export function playHint(compact: boolean, simulation: boolean): string {
  if (simulation) {
    return compact
      ? "Watching a simulation · Drag to rotate · Pinch to zoom"
      : "Watching a simulation · Drag to rotate · Scroll to zoom";
  }
  return compact
    ? "Drag to rotate · Pinch to zoom · Tap a piece, then a legal cell"
    : "Drag to rotate · Scroll to zoom · Click a piece, then a legal cell";
}

export function cameraDistanceForViewport(width: number, height: number): number {
  if (!isCompactViewport(width, height)) {
    return DESKTOP_CAMERA_DISTANCE;
  }
  return height > width ? COMPACT_PORTRAIT_CAMERA_DISTANCE : COMPACT_LANDSCAPE_CAMERA_DISTANCE;
}
