import {
  DEFAULT_VOLUME_CONTROL,
  VOLUME_STORAGE_KEY,
  beatPulse,
  clamp01,
  infinityThetaAt,
  volumeFromControl,
} from "./audioMath.ts";
import { infinityPoint } from "./infinityMath.ts";
import { t } from "./i18n/index.ts";

const WIDTH = 168;
const HEIGHT = 96;
const REGISTRY_KEY = "__tensorchessBgm";
let refreshMountedCopy: (() => void) | null = null;

export function refreshAmbienceCopy(): void {
  refreshMountedCopy?.();
}

type BgmRegistry = {
  tracks: HTMLAudioElement[];
};

export type Ambience = {
  readonly playing: boolean;
  stop: () => void;
  start: () => Promise<void>;
};

function registry(): BgmRegistry {
  const host = window as Window & { [REGISTRY_KEY]?: BgmRegistry };
  if (!host[REGISTRY_KEY]) {
    host[REGISTRY_KEY] = { tracks: [] };
  }
  return host[REGISTRY_KEY];
}

export function pauseAllAmbience(): void {
  for (const track of registry().tracks) {
    track.pause();
  }
  for (const media of document.querySelectorAll("audio,video")) {
    if (media instanceof HTMLMediaElement) {
      media.pause();
    }
  }
}

export function stopAllAmbience(): void {
  pauseAllAmbience();
  for (const track of registry().tracks) {
    track.removeAttribute("src");
    track.load();
    track.remove();
  }
  registry().tracks = [];
}

function register(track: HTMLAudioElement): void {
  for (const existing of registry().tracks) {
    if (existing !== track) {
      existing.pause();
      existing.removeAttribute("src");
      existing.load();
      existing.remove();
    }
  }
  for (const media of document.querySelectorAll("audio,video")) {
    if (media instanceof HTMLMediaElement && media !== track) {
      media.pause();
    }
  }
  registry().tracks = [track];
}

function readStoredVolume(): number {
  const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
  if (raw === null) {
    return DEFAULT_VOLUME_CONTROL;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? clamp01(parsed) : DEFAULT_VOLUME_CONTROL;
}

function trackUrl(): string {
  return `${import.meta.env.BASE_URL}audio/tendts-cosmic-swimmer.mp3`;
}

function existingTrack(): HTMLAudioElement {
  const found = document.querySelector<HTMLAudioElement>("#bgm");
  if (found) {
    return found;
  }
  const audio = new Audio(trackUrl());
  audio.id = "bgm";
  document.body.append(audio);
  return audio;
}

export function bootAmbience(): void {
  const audio = existingTrack();
  audio.loop = true;
  audio.preload = "auto";
  audio.autoplay = true;
  audio.setAttribute("playsinline", "");
  if (!audio.src) {
    audio.src = trackUrl();
  }
  audio.volume = volumeFromControl(readStoredVolume());
  void audio.play().catch(() => {});
}

export function mountAmbience(
  button: HTMLButtonElement,
  canvas: HTMLCanvasElement,
  volumeInput: HTMLInputElement,
): Ambience {
  const context2d = canvas.getContext("2d");
  if (!context2d) {
    throw new Error("Infinity canvas is missing a 2D context.");
  }
  const ctx = context2d;

  const audio = existingTrack();
  audio.loop = true;
  audio.preload = "auto";
  audio.autoplay = true;
  audio.setAttribute("playsinline", "");
  audio.id = "bgm";
  audio.hidden = true;
  if (!audio.getAttribute("src")) {
    audio.src = trackUrl();
  }
  register(audio);

  let outputGain = volumeFromControl(DEFAULT_VOLUME_CONTROL);

  const dpr = Math.min(window.devicePixelRatio, 2);
  canvas.width = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;
  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let playing = false;
  let halted = false;
  let frame = 0;
  const trail: { x: number; y: number }[] = [];

  function applyVolume(control: number): void {
    const next = clamp01(control);
    volumeInput.value = String(next);
    const output = volumeFromControl(next);
    outputGain = output;
    audio.volume = output;
    button.dataset.volume = output.toFixed(3);
    localStorage.setItem(VOLUME_STORAGE_KEY, String(next));
  }

  function setPlaying(next: boolean): void {
    playing = next;
    button.classList.toggle("is-playing", playing);
    button.dataset.playing = playing ? "true" : "false";
    button.setAttribute("aria-pressed", playing ? "true" : "false");
    button.setAttribute("aria-label", playing ? t("music.stop") : t("music.play"));
    button.title = playing ? t("music.stopTitle") : t("music.playTitle");
  }

  async function start(): Promise<void> {
    halted = false;
    audio.volume = outputGain;
    try {
      audio.muted = false;
      await audio.play();
      setPlaying(!audio.paused);
    } catch {
      try {
        audio.muted = true;
        await audio.play();
        audio.muted = false;
        if (audio.paused) {
          await audio.play();
        }
        setPlaying(!audio.paused);
      } catch {
        setPlaying(false);
      }
    }
  }

  function stop(): void {
    halted = true;
    pauseAllAmbience();
    setPlaying(false);
  }

  function drawCurve(scale: number): void {
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = playing ? 0.95 : 0.45;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const point = infinityPoint((i / 240) * Math.PI * 2);
      const x = cx + point.x * scale;
      const y = cy - point.y * scale * 1.7;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function reduceMotion(): boolean {
    if (typeof window.matchMedia !== "function") {
      throw new Error("matchMedia is required");
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function paint(): void {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    const time = audio.currentTime;
    const motion = !reduceMotion();
    const pulse = playing && motion ? beatPulse(time) : 0;
    const rhythm = pulse;
    const breath = playing && motion ? 1 + 0.035 * rhythm : 1;
    const scale = 52 * breath;
    drawCurve(scale);

    if (playing && motion) {
      const theta = infinityThetaAt(time);
      button.dataset.theta = theta.toFixed(3);
      button.dataset.beat = pulse.toFixed(3);

      for (let i = 0; i < trail.length; i++) {
        const point = trail[i];
        const alpha = (i + 1) / trail.length;
        ctx.fillStyle = `rgba(45, 212, 191, ${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(
          WIDTH / 2 + point.x * scale,
          HEIGHT / 2 - point.y * scale * 1.7,
          2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      const point = infinityPoint(theta);
      trail.push(point);
      if (trail.length > 36) {
        trail.shift();
      }
      const radius = 3.8 + 2.2 * rhythm;
      ctx.fillStyle = "#2dd4bf";
      ctx.shadowColor = "#2dd4bf";
      ctx.shadowBlur = 8 + 14 * rhythm;
      ctx.beginPath();
      ctx.arc(
        WIDTH / 2 + point.x * scale,
        HEIGHT / 2 - point.y * scale * 1.7,
        radius,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (playing) {
      trail.length = 0;
      button.dataset.theta = "0";
      button.dataset.beat = "0";
      const point = infinityPoint(0);
      ctx.fillStyle = "#2dd4bf";
      ctx.beginPath();
      ctx.arc(
        WIDTH / 2 + point.x * scale,
        HEIGHT / 2 - point.y * scale * 1.7,
        3.8,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else {
      trail.length = 0;
      button.dataset.theta = "0";
      button.dataset.beat = "0";
    }

    frame = requestAnimationFrame(paint);
  }

  button.addEventListener("click", (event) => {
    event.stopPropagation();
    if (playing) {
      stop();
      return;
    }
    void start();
  });

  volumeInput.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  });
  volumeInput.addEventListener("click", (event) => {
    event.stopPropagation();
  });
  volumeInput.addEventListener("input", () => {
    applyVolume(Number(volumeInput.value));
  });

  const unlock = (): void => {
    if (halted || !audio.paused) {
      return;
    }
    void start();
  };
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  window.addEventListener("touchstart", unlock);

  let attempts = 0;
  const retry = window.setInterval(() => {
    if (halted || !audio.paused || attempts >= 25) {
      window.clearInterval(retry);
      return;
    }
    attempts += 1;
    void start();
  }, 200);

  window.addEventListener("pagehide", () => {
    stopAllAmbience();
  });
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      cancelAnimationFrame(frame);
      window.clearInterval(retry);
      stopAllAmbience();
    });
  }

  refreshMountedCopy = () => {
    setPlaying(playing);
  };

  applyVolume(readStoredVolume());
  setPlaying(!audio.paused);
  paint();
  const kick = (): void => {
    if (!halted && audio.paused) {
      void start();
    }
  };
  audio.addEventListener("canplay", kick);
  audio.addEventListener("canplaythrough", kick);
  window.addEventListener("load", kick);
  window.addEventListener("pageshow", kick);
  void start();

  return {
    get playing() {
      return playing;
    },
    stop,
    start,
  };
}
