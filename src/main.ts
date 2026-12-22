import "./style.css";
import {
  AmbientLight,
  DirectionalLight,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  COPY,
  apply,
  cellKey,
  createGame,
  legalCommands,
  legalMovesFor,
  pieceAt,
  rankGame,
  type CellId,
  type Command,
  type GameState,
} from "../engine/src/index.ts";
import { bootAmbience, mountAmbience } from "./ambience.ts";
import {
  cellFromObject,
  createTetrahedralBoard,
  formatCell,
  setBoardHighlights,
  syncPieces,
} from "./board.ts";

bootAmbience();

const canvasEl = document.querySelector<HTMLCanvasElement>("#board");
const hintEl = document.querySelector<HTMLParagraphElement>("#hint");
const phaseEl = document.querySelector<HTMLParagraphElement>("#phase");
const statusEl = document.querySelector<HTMLParagraphElement>("#status");
const scoreEl = document.querySelector<HTMLParagraphElement>("#score");
const rankEl = document.querySelector<HTMLParagraphElement>("#rank");
const affectEl = document.querySelector<HTMLParagraphElement>("#affect");
const selectionEl = document.querySelector<HTMLParagraphElement>("#selection");
const actionsEl = document.querySelector<HTMLDivElement>("#actions");
const infinityEl = document.querySelector<HTMLButtonElement>("#infinity");
const infinityCanvasEl = document.querySelector<HTMLCanvasElement>("#infinity-curve");
const volumeEl = document.querySelector<HTMLInputElement>("#bgm-volume");

if (
  !canvasEl ||
  !hintEl ||
  !phaseEl ||
  !statusEl ||
  !scoreEl ||
  !rankEl ||
  !affectEl ||
  !selectionEl ||
  !actionsEl ||
  !infinityEl ||
  !infinityCanvasEl ||
  !volumeEl
) {
  throw new Error("TensorChess markup is missing HUD nodes.");
}

const canvas = canvasEl;
const hint = hintEl;
const phase = phaseEl;
const status = statusEl;
const score = scoreEl;
const rank = rankEl;
const affect = affectEl;
const selection = selectionEl;
const actions = actionsEl;
const infinity = infinityEl;
const infinityCanvas = infinityCanvasEl;
const volume = volumeEl;

const scene = new Scene();
const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(2.4, 1.8, 2.6);

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 1.6;
controls.maxDistance = 8;

scene.add(new AmbientLight(0xffffff, 0.7));
const keyLight = new DirectionalLight(0xffffff, 1.15);
keyLight.position.set(3, 4, 2);
scene.add(keyLight);
const fillLight = new DirectionalLight(0x9ecbff, 0.35);
fillLight.position.set(-3, -1, -2);
scene.add(fillLight);

const { group, cells, pieces } = createTetrahedralBoard();
scene.add(group);

const raycaster = new Raycaster();
const pointer = new Vector2();
let game: GameState = createGame();
let selected: CellId | null = null;
let pointerDown: { x: number; y: number } | null = null;

function currentLegalTargets(): CellId[] {
  if (!selected || game.phase !== "chess") {
    return [];
  }
  const piece = pieceAt(game, selected);
  if (!piece || piece.owner !== game.current) {
    return [];
  }
  return legalMovesFor(game, piece);
}

function renderHud(): void {
  const player = game.players[game.current];
  hint.textContent = COPY.hint;
  phase.textContent = COPY.phase[game.phase];
  status.textContent =
    game.phase === "ended"
      ? `Winner: ${game.winner ?? "draw"}`
      : `${COPY.players[game.current]} · cash ${player.cash} · turn ${game.turn}`;
  score.textContent = `Score W ${game.scores.white.toFixed(1)} · B ${game.scores.black.toFixed(1)}`;
  const ranked = rankGame(game);
  const whiteRank = ranked.find((card) => card.id === "white");
  const blackRank = ranked.find((card) => card.id === "black");
  const leader = ranked[0];
  rank.textContent = `Rank W ${whiteRank?.bet.glyph} ${whiteRank?.bet.name} · B ${blackRank?.bet.glyph} ${blackRank?.bet.name} · Lead ${leader?.id ?? "none"}`;
  affect.textContent = `L ${player.affect.love.toFixed(1)} · H ${player.affect.hate.toFixed(1)} · Y ${player.affect.loyalty.toFixed(1)} · J ${player.affect.jealousy.toFixed(1)}`;
  selection.textContent = formatCell(selected);

  actions.replaceChildren();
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
    } else {
      button.textContent = `${COPY.actions.twist} ${command.vertex}${command.direction === 1 ? "+" : "-"}`;
    }
    button.addEventListener("click", () => {
      game = apply(game, command);
      selected = null;
      paint();
    });
    actions.append(button);
  }
}

function paint(): void {
  setBoardHighlights(cells, selected, currentLegalTargets());
  syncPieces(pieces, game);
  renderHud();
}

function dispatch(command: Command): void {
  game = apply(game, command);
  selected = null;
  paint();
}

function resize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function pickCell(event: PointerEvent): void {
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
      dispatch({ type: "MovePiece", from: selected, to: cell });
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

window.addEventListener("resize", resize);

function tick(): void {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

mountAmbience(infinity, infinityCanvas, volume);
paint();
tick();
