import { THEME } from "./theme.ts";

export const STAGE_SEAL_OPACITY = 0.24;
export const STAGE_SEAL_BLACK_THRESHOLD = 12;

export type ContainFitRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function assertPositiveFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive finite number`);
  }
}

export function containFitRect(
  viewWidth: number,
  viewHeight: number,
  imageWidth: number,
  imageHeight: number,
): ContainFitRect {
  assertPositiveFinite(viewWidth, "viewport width");
  assertPositiveFinite(viewHeight, "viewport height");
  assertPositiveFinite(imageWidth, "image width");
  assertPositiveFinite(imageHeight, "image height");
  const scale = Math.min(viewWidth / imageWidth, viewHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    x: (viewWidth - width) / 2,
    y: (viewHeight - height) / 2,
    width,
    height,
  };
}

export function knockOutNearBlack(
  data: Uint8ClampedArray,
  threshold = STAGE_SEAL_BLACK_THRESHOLD,
): void {
  if (!Number.isFinite(threshold) || threshold < 0) {
    throw new Error("black threshold must be a non-negative finite number");
  }
  for (let i = 0; i < data.length; i += 4) {
    const red = data[i] ?? 0;
    const green = data[i + 1] ?? 0;
    const blue = data[i + 2] ?? 0;
    if (red <= threshold && green <= threshold && blue <= threshold) {
      data[i + 3] = 0;
    }
  }
}

export function stageSealUrl(baseUrl = import.meta.env.BASE_URL): string {
  if (!baseUrl) {
    throw new Error("stage seal base URL is required");
  }
  return `${baseUrl}stage-seal.png`;
}

export function paintStageBackdrop(
  target: HTMLCanvasElement,
  image: CanvasImageSource & { width: number; height: number },
  viewWidth: number,
  viewHeight: number,
  pixelRatio: number,
  opacity = STAGE_SEAL_OPACITY,
): void {
  assertPositiveFinite(viewWidth, "viewport width");
  assertPositiveFinite(viewHeight, "viewport height");
  assertPositiveFinite(pixelRatio, "pixel ratio");
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new Error("seal opacity must be between 0 and 1");
  }

  const width = Math.max(1, Math.floor(viewWidth * pixelRatio));
  const height = Math.max(1, Math.floor(viewHeight * pixelRatio));
  target.width = width;
  target.height = height;

  const context = target.getContext("2d");
  if (!context) {
    throw new Error("2D canvas is required for the stage backdrop");
  }

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);
  context.fillStyle = THEME.bg;
  context.fillRect(0, 0, width, height);

  const fit = containFitRect(width, height, image.width, image.height);
  const stamp = document.createElement("canvas");
  stamp.width = Math.max(1, Math.round(fit.width));
  stamp.height = Math.max(1, Math.round(fit.height));
  const stampContext = stamp.getContext("2d");
  if (!stampContext) {
    throw new Error("2D canvas is required for the stage seal");
  }
  stampContext.drawImage(image, 0, 0, stamp.width, stamp.height);
  const pixels = stampContext.getImageData(0, 0, stamp.width, stamp.height);
  knockOutNearBlack(pixels.data);
  stampContext.putImageData(pixels, 0, 0);

  context.globalAlpha = opacity;
  context.drawImage(stamp, fit.x, fit.y, fit.width, fit.height);
  context.globalAlpha = 1;
}

export function loadStageSeal(url = stageSealUrl()): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
        reject(new Error("stage seal has no pixels"));
        return;
      }
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error(`stage seal failed to load from ${url}`));
    };
    image.src = url;
  });
}
