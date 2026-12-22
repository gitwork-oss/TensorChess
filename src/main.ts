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
  createTetrahedralBoard,
  formatCell,
  setHighlightedCell,
  type CellId,
} from "./board.ts";

const canvasEl = document.querySelector<HTMLCanvasElement>("#board");
const selectionElNode = document.querySelector<HTMLParagraphElement>("#selection");

if (!canvasEl || !selectionElNode) {
  throw new Error("TensorChess markup is missing the canvas or selection HUD.");
}

const canvas = canvasEl;
const selectionEl = selectionElNode;

const scene = new Scene();
scene.background = null;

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

const { group, cells } = createTetrahedralBoard();
scene.add(group);

const raycaster = new Raycaster();
const pointer = new Vector2();
let selected: CellId | null = null;
let pointerDown: { x: number; y: number } | null = null;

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
    cells.map((cell) => cell.mesh),
    false,
  );
  const hit = hits[0];
  selected = hit ? (hit.object.userData.cell as CellId) : null;
  setHighlightedCell(cells, selected);
  selectionEl.textContent = formatCell(selected);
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

tick();
