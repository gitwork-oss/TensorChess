import {
  DEFAULT_VOLUME_CONTROL,
  VOLUME_STORAGE_KEY,
  beatPulse,
  clamp01,
  infinityThetaAt,
  volumeFromControl,
} from "./audioMath.ts";
import { infinityPoint } from "./infinityMath.ts";

const TRACK = `${import.meta.env.BASE_URL}audio/tendts-cosmic-swimmer.mp3`;
const WIDTH = 168;
const HEIGHT = 96;
const REGISTRY_KEY = "__tensorchessBgm";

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
  stopAllAmbience();
  registry().tracks.push(track);
}

function readStoredVolume(): number {
  const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
  if (raw === null) {
    return DEFAULT_VOLUME_CONTROL;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? clamp01(parsed) : DEFAULT_VOLUME_CONTROL;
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

  const audio = new Audio(TRACK);
  audio.loop = true;
  audio.preload = "auto";
  audio.autoplay = true;
  audio.id = "bgm";
  audio.hidden = true;
  audio.volume = 1;
  document.body.append(audio);
  register(audio);

  const audioCtx = new AudioContext();
  const source = audioCtx.createMediaElementSource(audio);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  const gain = audioCtx.createGain();
  source.connect(analyser);
  analyser.connect(gain);
  gain.connect(audioCtx.destination);
  const spectrum = new Uint8Array(analyser.frequencyBinCount);

  const dpr = Math.min(window.devicePixelRatio, 2);
  canvas.width = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;
  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let playing = false;
  let halted = false;
  let frame = 0;
  let prevBass = 0;
  const trail: { x: number; y: number }[] = [];

  function applyVolume(control: number): void {
    const next = clamp01(control);
    volumeInput.value = String(next);
    const output = volumeFromControl(next);
    gain.gain.value = output;
    button.dataset.volume = output.toFixed(3);
    localStorage.setItem(VOLUME_STORAGE_KEY, String(next));
  }

  function bassEnergy(): number {
    analyser.getByteFrequencyData(spectrum);
    let sum = 0;
    const bins = Math.min(8, spectrum.length);
    for (let i = 0; i < bins; i++) {
      sum += spectrum[i] ?? 0;
    }
    return bins === 0 ? 0 : sum / (bins * 255);
  }

  function setPlaying(next: boolean): void {
    playing = next;
    button.classList.toggle("is-playing", playing);
    button.dataset.playing = playing ? "true" : "false";
    button.setAttribute("aria-pressed", playing ? "true" : "false");
    button.setAttribute(
      "aria-label",
      playing ? "Stop Tendts Cosmic Swimmer" : "Play Tendts Cosmic Swimmer",
    );
    button.title = playing ? "Click to stop music" : "Click to play music";
  }

  async function start(): Promise<void> {
    halted = false;
    try {
      if (audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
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
    ctx.strokeStyle = "#f0c14b";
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

  function paint(): void {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    const time = audio.currentTime;
    const pulse = playing ? beatPulse(time) : 0;
    const bass = playing ? bassEnergy() : 0;
    const onset = Math.max(0, bass - prevBass);
    prevBass = bass;
    const rhythm = Math.min(1, pulse * 0.72 + bass * 0.55 + onset * 1.4);
    const breath = playing ? 1 + 0.07 * rhythm : 1;
    const scale = 52 * breath;
    drawCurve(scale);

    if (playing) {
      const theta = infinityThetaAt(time);
      button.dataset.theta = theta.toFixed(3);
      button.dataset.beat = pulse.toFixed(3);

      for (let i = 0; i < trail.length; i++) {
        const point = trail[i];
        const alpha = (i + 1) / trail.length;
        ctx.fillStyle = `rgba(126, 200, 227, ${alpha * 0.7})`;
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
      const radius = 3.6 + 4.4 * rhythm;
      ctx.fillStyle = "#7ec8e3";
      ctx.shadowColor = "#7ec8e3";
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

  window.addEventListener(
    "pointerdown",
    (event) => {
      if (
        button.contains(event.target as Node) ||
        volumeInput.contains(event.target as Node) ||
        playing
      ) {
        return;
      }
      void start();
    },
    { once: true },
  );

  window.addEventListener("pagehide", () => {
    stopAllAmbience();
    void audioCtx.close();
  });
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      cancelAnimationFrame(frame);
      stopAllAmbience();
      void audioCtx.close();
    });
  }

  applyVolume(readStoredVolume());
  setPlaying(false);
  paint();
  audio.addEventListener(
    "canplay",
    () => {
      if (!halted && !playing) {
        void start();
      }
    },
    { once: true },
  );
  void start();

  return {
    get playing() {
      return playing;
    },
    stop,
    start,
  };
}
