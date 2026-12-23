import "./style.css";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  Color,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  COPY,
  cellKey,
  legalCommands,
  legalMovesFor,
  pieceAt,
  rankGame,
  type CellId,
  type Command,
  type GameState,
} from "../engine/src/index.ts";
import {
  LocalMatchSession,
  createMatchRepository,
  type SessionSnapshot,
} from "./match/index.ts";
import { bootAmbience, mountAmbience } from "./ambience.ts";
import {
  cameraDistanceForViewport,
  isCompactViewport,
  playHint,
} from "./layout.ts";
import {
  FACE_GODS,
  divineOrder,
  favorShare,
  godImpact,
  godImpactBanner,
  omenBetween,
  templeCounts,
} from "./olympus.ts";
import { GodSignature } from "./godMoves.ts";
import {
  cellFromObject,
  createTetrahedralBoard,
  formatCell,
  setBoardHighlights,
  syncPieces,
} from "./board.ts";
import { GreedyScorePolicy, SimulationRunner } from "./sim/index.ts";
import { THEME } from "./theme.ts";

bootAmbience();

const canvasEl = document.querySelector<HTMLCanvasElement>("#board");
const appEl = document.querySelector<HTMLDivElement>("#app");
const hudEl = document.querySelector<HTMLElement>("#hud");
const hudToggleEl = document.querySelector<HTMLButtonElement>("#hud-toggle");
const hintEl = document.querySelector<HTMLParagraphElement>("#hint");
const omenEl = document.querySelector<HTMLParagraphElement>("#omen");
const phaseEl = document.querySelector<HTMLParagraphElement>("#phase");
const statusEl = document.querySelector<HTMLParagraphElement>("#status");
const scoreEl = document.querySelector<HTMLParagraphElement>("#score");
const rankEl = document.querySelector<HTMLParagraphElement>("#rank");
const affectEl = document.querySelector<HTMLParagraphElement>("#affect");
const selectionEl = document.querySelector<HTMLParagraphElement>("#selection");
const templesEl = document.querySelector<HTMLDivElement>("#temples");
const favorWhiteEl = document.querySelector<HTMLElement>("#favor-white");
const favorBlackEl = document.querySelector<HTMLElement>("#favor-black");
const favorWhiteNEl = document.querySelector<HTMLSpanElement>("#favor-white-n");
const favorBlackNEl = document.querySelector<HTMLSpanElement>("#favor-black-n");
const actionsEl = document.querySelector<HTMLDivElement>("#actions");
const infinityEl = document.querySelector<HTMLButtonElement>("#infinity");
const infinityCanvasEl = document.querySelector<HTMLCanvasElement>("#infinity-curve");
const volumeEl = document.querySelector<HTMLInputElement>("#bgm-volume");
const lobbyEl = document.querySelector<HTMLElement>("#lobby");
const handoffEl = document.querySelector<HTMLElement>("#handoff");
const startMatchEl = document.querySelector<HTMLButtonElement>("#start-match");
const startSimEl = document.querySelector<HTMLButtonElement>("#start-sim");
const whiteNameEl = document.querySelector<HTMLInputElement>("#white-name");
const blackNameEl = document.querySelector<HTMLInputElement>("#black-name");
const savedMatchesEl = document.querySelector<HTMLDivElement>("#saved-matches");
const handoffTitleEl = document.querySelector<HTMLHeadingElement>("#handoff-title");
const handoffCopyEl = document.querySelector<HTMLParagraphElement>("#handoff-copy");
const handoffReadyEl = document.querySelector<HTMLButtonElement>("#handoff-ready");
const lobbyReturnEl = document.querySelector<HTMLButtonElement>("#lobby-return");
const simToggleEl = document.querySelector<HTMLButtonElement>("#sim-toggle");

if (
  !canvasEl ||
  !appEl ||
  !hudEl ||
  !hudToggleEl ||
  !hintEl ||
  !omenEl ||
  !phaseEl ||
  !statusEl ||
  !scoreEl ||
  !rankEl ||
  !affectEl ||
  !selectionEl ||
  !templesEl ||
  !favorWhiteEl ||
  !favorBlackEl ||
  !favorWhiteNEl ||
  !favorBlackNEl ||
  !actionsEl ||
  !infinityEl ||
  !infinityCanvasEl ||
  !volumeEl ||
  !lobbyEl ||
  !handoffEl ||
  !startMatchEl ||
  !startSimEl ||
  !whiteNameEl ||
  !blackNameEl ||
  !savedMatchesEl ||
  !handoffTitleEl ||
  !handoffCopyEl ||
  !handoffReadyEl ||
  !lobbyReturnEl ||
  !simToggleEl
) {
  throw new Error("TensorChess markup is missing HUD nodes.");
}

const canvas = canvasEl;
const app = appEl;
const hud = hudEl;
const hudToggle = hudToggleEl;
const hint = hintEl;
const omen = omenEl;
const phase = phaseEl;
const status = statusEl;
const score = scoreEl;
const rank = rankEl;
const affect = affectEl;
const selection = selectionEl;
const temples = templesEl;
const favorWhite = favorWhiteEl;
const favorBlack = favorBlackEl;
const favorWhiteN = favorWhiteNEl;
const favorBlackN = favorBlackNEl;
const actions = actionsEl;
const infinity = infinityEl;
const infinityCanvas = infinityCanvasEl;
const volume = volumeEl;
const lobby = lobbyEl;
const handoff = handoffEl;
const startMatch = startMatchEl;
const startSim = startSimEl;
const whiteName = whiteNameEl;
const blackName = blackNameEl;
const savedMatches = savedMatchesEl;
const handoffTitle = handoffTitleEl;
const handoffCopy = handoffCopyEl;
const handoffReady = handoffReadyEl;
const lobbyReturn = lobbyReturnEl;
const simToggle = simToggleEl;

const scene = new Scene();
const camera = new PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(1.95, 1.52, 2.12);

const context = canvas.getContext("webgl2", {
  alpha: false,
  antialias: true,
  depth: true,
  stencil: false,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
  powerPreference: "default",
  failIfMajorPerformanceCaveat: false,
});
if (!context) {
  throw new Error("WebGL2 is required");
}
const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false });
renderer.setClearColor(THEME.bg, 1);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
scene.background = new Color(THEME.bg);

function syncRendererSize(): void {
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
}

syncRendererSize();

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 1.2;
controls.maxDistance = 6;

scene.add(new AmbientLight(0xf4efe4, 0.78));
scene.add(new HemisphereLight(0xf0d78c, 0x0b1020, 0.72));
const keyLight = new DirectionalLight(0xfff1c9, 2.1);
keyLight.position.set(3.2, 4.4, 2.4);
scene.add(keyLight);
const fillLight = new DirectionalLight(0x7aa2d6, 0.42);
fillLight.position.set(-2.6, 0.4, -1.8);
scene.add(fillLight);
const rimLight = new DirectionalLight(0xf4efe4, 0.38);
rimLight.position.set(-1.2, 1.6, 2.8);
scene.add(rimLight);

const { group, cells, pieces } = createTetrahedralBoard();
group.scale.setScalar(1.12);
scene.add(group);
const signature = new GodSignature();
group.add(signature.group);

const raycaster = new Raycaster();
const pointer = new Vector2();
let session: LocalMatchSession | null = null;
let runner: SimulationRunner | null = null;
let snapshot: SessionSnapshot = { view: "lobby", match: null, saved: [] };
let selected: CellId | null = null;
let pointerDown: { x: number; y: number } | null = null;
let simulationMatchId: string | null = null;
let hudOpen = !isCompactViewport(window.innerWidth, window.innerHeight);
let lastCompact: boolean | null = null;
let lastGame: GameState | null = null;
let lastOmenKey = "";
let omenTimer = 0;
let lastEndedMatchId: string | null = null;
let godOmenTimer = 0;

function isSimulation(): boolean {
  return snapshot.match?.mode === "simulation";
}

function currentGame(): GameState | null {
  return snapshot.match?.state ?? null;
}

function currentLegalTargets(): CellId[] {
  const game = currentGame();
  if (!game || !selected || game.phase !== "chess" || snapshot.view !== "play") {
    return [];
  }
  const piece = pieceAt(game, selected);
  if (!piece || piece.owner !== game.current) {
    return [];
  }
  return legalMovesFor(game, piece);
}

function seatName(game: GameState): string {
  return snapshot.match?.seats[game.current] ?? COPY.players[game.current];
}

function renderSavedMatches(): void {
  savedMatches.replaceChildren();
  if (snapshot.saved.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = COPY.lobby.empty;
    savedMatches.append(empty);
    return;
  }

  for (const match of snapshot.saved) {
    const row = document.createElement("div");
    row.className = "saved-match";
    const label = document.createElement("p");
    const stamp = new Date(match.updatedAt).toLocaleString();
    const mode = match.mode === "simulation" ? "oracle" : "contest";
    label.textContent = `${match.seats.white} vs ${match.seats.black} · ${mode} · ${match.state.phase} · ${stamp}`;
    const buttons = document.createElement("div");
    buttons.className = "saved-match-actions";
    const resume = document.createElement("button");
    resume.type = "button";
    resume.textContent = COPY.lobby.resume;
    resume.addEventListener("click", () => {
      void session?.resume(match.id);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = COPY.lobby.remove;
    remove.addEventListener("click", () => {
      void session?.deleteSaved(match.id);
    });
    buttons.append(resume, remove);
    row.append(label, buttons);
    savedMatches.append(row);
  }
}

function syncHudDock(): void {
  const compact = isCompactViewport(window.innerWidth, window.innerHeight);
  const dock = compact && snapshot.view === "play" ? hud.getBoundingClientRect().height : 0;
  document.documentElement.style.setProperty("--hud-dock", `${Math.round(dock)}px`);
}

function renderTemples(game: GameState): void {
  temples.replaceChildren();
  const white = templeCounts(game.ownership, "white");
  const black = templeCounts(game.ownership, "black");
  for (const god of FACE_GODS) {
    const chip = document.createElement("div");
    chip.className = "temple";
    chip.style.borderColor = god.accent;
    const title = document.createElement("strong");
    title.textContent = god.god;
    const detail = document.createElement("span");
    detail.textContent = `${white[god.face]} · ${black[god.face]} temples`;
    chip.append(title, detail);
    temples.append(chip);
  }
}

function renderFavor(game: GameState | null): void {
  const whiteScore = game?.scores.white ?? 0;
  const blackScore = game?.scores.black ?? 0;
  const share = favorShare(whiteScore, blackScore);
  favorWhite.style.width = `${share.white}%`;
  favorBlack.style.width = `${share.black}%`;
  favorWhiteN.textContent = whiteScore.toFixed(0);
  favorBlackN.textContent = blackScore.toFixed(0);
}

function showOmen(text: string | null, holdMs = 4200): void {
  window.clearTimeout(omenTimer);
  if (!text || snapshot.view !== "play") {
    omen.hidden = true;
    omen.textContent = "";
    return;
  }
  omen.hidden = false;
  omen.textContent = text;
  omenTimer = window.setTimeout(() => {
    omen.hidden = true;
  }, holdMs);
}

function stopGodMove(): void {
  window.clearTimeout(godOmenTimer);
  signature.stop();
  lastEndedMatchId = null;
}

function maybePlayGodMove(): void {
  const match = snapshot.match;
  if (!match || snapshot.view !== "play") {
    stopGodMove();
    return;
  }
  if (match.state.phase !== "ended") {
    if (lastEndedMatchId === match.id) {
      stopGodMove();
    }
    return;
  }
  if (lastEndedMatchId === match.id) {
    return;
  }
  lastEndedMatchId = match.id;
  try {
    const result = godImpact(match.state, match.history);
    signature.play(result.winner.face, cells, performance.now());
    window.clearTimeout(godOmenTimer);
    godOmenTimer = window.setTimeout(() => {
      showOmen(godImpactBanner(result), 5200);
    }, 1800);
  } catch (error) {
    console.error(error);
    signature.stop();
  }
}

function renderHud(): void {
  const game = currentGame();
  const compact = isCompactViewport(window.innerWidth, window.innerHeight);
  hint.textContent = playHint(compact, isSimulation());
  lobby.classList.toggle("hidden", snapshot.view !== "lobby");
  handoff.classList.toggle("hidden", snapshot.view !== "handoff");
  app.classList.toggle("is-lobby", snapshot.view === "lobby");
  app.classList.toggle("is-handoff", snapshot.view === "handoff");
  app.classList.toggle("is-play", snapshot.view === "play");
  hud.classList.toggle("is-open", hudOpen || !compact);
  hudToggle.hidden = !compact;
  hudToggle.setAttribute("aria-expanded", hudOpen || !compact ? "true" : "false");
  hudToggle.textContent = hudOpen ? "Hide" : "Match";
  lobbyReturn.hidden = snapshot.view === "lobby";
  lobbyReturn.textContent = COPY.hud.lobby;
  const showSimToggle =
    isSimulation() && snapshot.view === "play" && snapshot.match?.state.phase !== "ended";
  simToggle.hidden = !showSimToggle;
  simToggle.textContent = runner?.isPaused ? COPY.hud.resume : COPY.hud.pause;
  renderSavedMatches();

  if (!game) {
    phase.textContent = COPY.lobby.title;
    status.textContent = "Enter the contest or consult the oracle";
    score.textContent = "Favor 0 · 0";
    rank.textContent = "Mortal · Ω1 Infyn";
    affect.textContent = "Love / hate / loyalty";
    selection.textContent = formatCell(null);
    temples.replaceChildren();
    renderFavor(null);
    actions.replaceChildren();
    showOmen(null);
    lastGame = null;
    lastOmenKey = "";
    stopGodMove();
    return;
  }

  const player = game.players[game.current];
  phase.textContent = COPY.phase[game.phase];
  status.textContent =
    game.phase === "ended"
      ? `Laurels: ${
          game.winner === "white" || game.winner === "black"
            ? snapshot.match?.seats[game.winner] ?? game.winner
            : "draw"
        }`
      : `${seatName(game)} · ${player.cash} drachmae · turn ${game.turn}`;
  score.textContent = `Favor ${game.scores.white.toFixed(1)} · ${game.scores.black.toFixed(1)}`;
  const ranked = rankGame(game);
  const whiteRank = ranked.find((card) => card.id === "white");
  const blackRank = ranked.find((card) => card.id === "black");
  const leader = ranked[0];
  rank.textContent = `${divineOrder(whiteRank?.bet.house ?? "clyma")} ${whiteRank?.bet.glyph} ${whiteRank?.bet.name} · ${divineOrder(blackRank?.bet.house ?? "clyma")} ${blackRank?.bet.glyph} ${blackRank?.bet.name} · Lead ${leader?.id ?? "none"}`;
  affect.textContent = `L ${player.affect.love.toFixed(1)} · H ${player.affect.hate.toFixed(1)} · Y ${player.affect.loyalty.toFixed(1)} · J ${player.affect.jealousy.toFixed(1)}`;
  selection.textContent = formatCell(selected);
  renderTemples(game);
  renderFavor(game);
  const seats = snapshot.match?.seats ?? COPY.players;
  const omenKey = `${game.ply}:${game.phase}:${game.players.white.captures}:${game.players.black.captures}:${game.turn}`;
  if (omenKey !== lastOmenKey) {
    showOmen(omenBetween(lastGame, game, seats));
    lastOmenKey = omenKey;
    lastGame = game;
  }

  if (snapshot.view === "handoff") {
    const nextName = snapshot.match?.seats[game.current] ?? COPY.players[game.current];
    handoffTitle.textContent = `${nextName} approaches`;
    handoffCopy.textContent = "Pass the device, then approach the altar.";
    handoffReady.textContent = COPY.handoff.ready;
  }

  actions.replaceChildren();
  if (snapshot.view !== "play" || isSimulation()) {
    return;
  }
  for (const command of legalCommands(game)) {
    if (command.type === "MovePiece") {
      continue;
    }
    const button = document.createElement("button");
    button.type = "button";
    if (command.type === "BuyCell") {
      button.textContent = COPY.actions.buy;
    } else if (command.type === "SkipBuy") {
      button.textContent = COPY.actions.skipBuy;
    } else if (command.type === "SkipTwist") {
      button.textContent = COPY.actions.skipTwist;
    } else if (command.type === "SkipChess") {
      button.textContent = COPY.actions.skipChess;
    } else {
      button.textContent = `${COPY.actions.twist} ${command.vertex}${command.direction === 1 ? "+" : "-"}`;
    }
    button.addEventListener("click", () => {
      void dispatch(command);
    });
    actions.append(button);
  }
}

function paint(): void {
  const game = currentGame();
  if (game) {
    setBoardHighlights(cells, selected, currentLegalTargets());
    syncPieces(pieces, game);
  }
  renderHud();
  maybePlayGodMove();
  syncHudDock();
}

async function dispatch(command: Command): Promise<void> {
  if (!session) {
    return;
  }
  await session.dispatch(command);
  selected = null;
}

function resize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  syncRendererSize();
  const compact = isCompactViewport(width, height);
  document.documentElement.classList.toggle("is-compact", compact);
  if (lastCompact !== compact) {
    lastCompact = compact;
    hudOpen = !compact;
    camera.position.setLength(cameraDistanceForViewport(width, height));
    paint();
    return;
  }
  syncHudDock();
}

function pickCell(event: PointerEvent): void {
  const game = currentGame();
  if (!game || snapshot.view !== "play" || isSimulation()) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(
    [...pieces.children, ...cells.map((cell) => cell.mesh)],
    true,
  );
  const hit = hits[0];
  const cell = hit ? cellFromObject(hit.object) : null;

  if (!cell) {
    selected = null;
    paint();
    return;
  }

  if (game.phase === "chess" && selected) {
    const legal = currentLegalTargets();
    if (legal.some((candidate) => cellKey(candidate) === cellKey(cell))) {
      void dispatch({ type: "MovePiece", from: selected, to: cell });
      return;
    }
  }

  selected = cell;
  paint();
}

canvas.addEventListener("pointerdown", (event) => {
  pointerDown = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener("pointerup", (event) => {
  if (!pointerDown) {
    return;
  }
  const dx = event.clientX - pointerDown.x;
  const dy = event.clientY - pointerDown.y;
  pointerDown = null;
  if (dx * dx + dy * dy > 16) {
    return;
  }
  pickCell(event);
});

hudToggle.addEventListener("click", () => {
  hudOpen = !hudOpen;
  paint();
});

window.addEventListener("resize", resize);
resize();

function tick(): void {
  signature.update(performance.now());
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

mountAmbience(infinity, infinityCanvas, volume);
paint();
tick();

function syncSimulation(): void {
  const match = snapshot.match;
  if (!runner || !match || match.mode !== "simulation" || snapshot.view !== "play") {
    runner?.stop();
    simulationMatchId = null;
    return;
  }
  if (match.state.phase === "ended") {
    runner.stop();
    return;
  }
  if (simulationMatchId !== match.id) {
    simulationMatchId = match.id;
    runner.start();
  }
}

startMatch.addEventListener("click", () => {
  void session?.startLocal({
    white: whiteName.value,
    black: blackName.value,
  });
});
startSim.addEventListener("click", () => {
  void session?.startSimulation();
});
simToggle.addEventListener("click", () => {
  if (!runner) {
    return;
  }
  if (runner.isPaused) {
    runner.resume();
  } else {
    runner.pause();
  }
  paint();
});
handoffReady.addEventListener("click", () => {
  session?.acknowledgeHandoff();
});
lobbyReturn.addEventListener("click", () => {
  selected = null;
  runner?.stop();
  simulationMatchId = null;
  stopGodMove();
  void session?.leaveToLobby();
});

async function bootMatch(): Promise<void> {
  const repo = await createMatchRepository();
  session = new LocalMatchSession(repo);
  runner = new SimulationRunner(session, new GreedyScorePolicy());
  session.subscribe((next) => {
    snapshot = next;
    paint();
    syncSimulation();
  });
  await session.refreshLobby();
}

void bootMatch();
