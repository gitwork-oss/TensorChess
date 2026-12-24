import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import {
  DEFAULT_TOPOLOGY,
  FACE_DIVISIONS,
  cellKey,
  type CellId,
  type GameState,
} from "../engine/src/index.ts";
import { t } from "./i18n/index.ts";
import { createPieceMesh, disposeObject } from "./pieces.ts";
import { cellPose, type PiecePose } from "./pieceMotion.ts";
import { FACE_ACCENTS, THEME } from "./theme.ts";

export { FACE_DIVISIONS };
export type { CellId };

export type BoardCell = CellId & {
  mesh: Mesh;
  baseColor: Color;
};

const LIGHT = new Color(THEME.lightCell);
const DARK = new Color(THEME.darkCell);
const HIGHLIGHT = new Color(THEME.highlight);
const LEGAL = new Color(THEME.legal);
const EDGE = new Color(THEME.edge);
const UP = new Vector3(0, 1, 0);

function cellBaseColor(face: number, up: boolean): Color {
  const accent = new Color(FACE_ACCENTS[face] ?? THEME.brand);
  const base = (up ? LIGHT : DARK).clone();
  return base.lerp(accent, up ? 0.14 : 0.28);
}

function triangleGeometry(a: Vector3, b: Vector3, c: Vector3): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function inset(corners: [{ x: number; y: number; z: number }, { x: number; y: number; z: number }, { x: number; y: number; z: number }]): [Vector3, Vector3, Vector3] {
  const points = corners.map((corner) => new Vector3(corner.x, corner.y, corner.z));
  const center = points[0].clone().add(points[1]).add(points[2]).multiplyScalar(1 / 3);
  return [
    points[0].lerp(center, 0.06),
    points[1].lerp(center, 0.06),
    points[2].lerp(center, 0.06),
  ];
}

function createEdgeLines(): LineSegments {
  const positions: number[] = [];
  const vertices = [
    new Vector3(1, 1, 1).normalize(),
    new Vector3(1, -1, -1).normalize(),
    new Vector3(-1, 1, -1).normalize(),
    new Vector3(-1, -1, 1).normalize(),
  ];
  for (let i = 0; i < vertices.length; i += 1) {
    for (let j = i + 1; j < vertices.length; j += 1) {
      positions.push(
        vertices[i].x,
        vertices[i].y,
        vertices[i].z,
        vertices[j].x,
        vertices[j].y,
        vertices[j].z,
      );
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return new LineSegments(
    geometry,
    new LineBasicMaterial({ color: EDGE, transparent: true, opacity: 0.7 }),
  );
}

export function cellFromObject(object: { userData: { cell?: CellId }; parent: unknown } | null): CellId | null {
  let current = object;
  while (current) {
    const cell = current.userData.cell;
    if (cell) {
      return cell;
    }
    current = current.parent as typeof current;
  }
  return null;
}

export function createTetrahedralBoard(): {
  group: Group;
  cells: BoardCell[];
  pieces: Group;
} {
  const group = new Group();
  const cells: BoardCell[] = [];
  const pieces = new Group();

  for (const cell of DEFAULT_TOPOLOGY.cells) {
    const [a, b, c] = inset(cell.corners);
    const color = cellBaseColor(cell.face, cell.up);
    const material = new MeshStandardMaterial({
      color,
      roughness: cell.up ? 0.38 : 0.58,
      metalness: cell.up ? 0.08 : 0.16,
      side: DoubleSide,
      flatShading: true,
    });
    const mesh = new Mesh(triangleGeometry(a, b, c), material);
    mesh.userData.cell = { face: cell.face, index: cell.index };
    group.add(mesh);
    cells.push({
      face: cell.face,
      index: cell.index,
      mesh,
      baseColor: color,
    });
  }

  group.add(createEdgeLines());
  group.add(pieces);
  return { group, cells, pieces };
}

export function setBoardHighlights(
  cells: BoardCell[],
  selected: CellId | null,
  legal: CellId[],
): void {
  const legalKeys = new Set(legal.map(cellKey));
  for (const cell of cells) {
    const material = cell.mesh.material as MeshStandardMaterial;
    const key = cellKey(cell);
    const isSelected =
      selected !== null && cell.face === selected.face && cell.index === selected.index;
    const isLegal = legalKeys.has(key);
    const color = isSelected ? HIGHLIGHT : isLegal ? LEGAL : cell.baseColor;
    material.color.copy(color);
    material.emissive.copy(isSelected || isLegal ? color : new Color(0x000000));
    material.emissiveIntensity = isSelected ? 0.35 : isLegal ? 0.22 : 0;
  }
}

function meshForPiece(group: Group, pieceId: string): Group | null {
  for (const child of group.children) {
    if (child.userData.pieceId === pieceId) {
      return child as Group;
    }
  }
  return null;
}

export function applyPiecePose(mesh: Group, pose: PiecePose, cell: CellId): void {
  const normal = new Vector3(pose.normal.x, pose.normal.y, pose.normal.z);
  mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, normal));
  mesh.position.set(pose.position.x, pose.position.y, pose.position.z);
  mesh.userData.cell = cell;
}

export function syncPieces(
  group: Group,
  state: GameState,
  heldCaptures: GameState["pieces"] = [],
): void {
  const visible = [...state.pieces, ...heldCaptures];
  const keep = new Set(visible.map((piece) => piece.id));

  for (const child of [...group.children]) {
    const pieceId = child.userData.pieceId;
    if (typeof pieceId !== "string" || !keep.has(pieceId)) {
      group.remove(child);
      disposeObject(child as Group);
    }
  }

  for (const piece of visible) {
    const cell = DEFAULT_TOPOLOGY.byKey.get(cellKey(piece.cell));
    if (!cell) {
      throw new Error(`unknown cell ${cellKey(piece.cell)}`);
    }
    let mesh = meshForPiece(group, piece.id);
    if (!mesh) {
      mesh = createPieceMesh(piece.kind, piece.owner);
      mesh.userData.pieceId = piece.id;
      group.add(mesh);
    }
    applyPiecePose(mesh, cellPose(piece.cell), piece.cell);
  }
}

export function applyPresentationPoses(
  group: Group,
  poses: Map<string, PiecePose>,
  cells: Map<string, CellId>,
): void {
  for (const [pieceId, pose] of poses) {
    const mesh = meshForPiece(group, pieceId);
    const cell = cells.get(pieceId);
    if (!mesh || !cell) {
      throw new Error(`missing mesh for piece ${pieceId}`);
    }
    applyPiecePose(mesh, pose, cell);
  }
}

export function formatCell(cell: CellId | null): string {
  if (!cell) {
    return t("cell.none");
  }
  const god = ["Ares", "Aphrodite", "Athena", "Zeus"][cell.face] ?? t("cell.unknownFace", { face: cell.face });
  return t("cell.selected", { god, index: cell.index });
}
