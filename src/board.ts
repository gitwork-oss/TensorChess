import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import {
  DEFAULT_TOPOLOGY,
  FACE_DIVISIONS,
  cellKey,
  type CellId,
  type GameState,
  type PieceKind,
} from "../engine/src/index.ts";

export { FACE_DIVISIONS };
export type { CellId };

export type BoardCell = CellId & {
  mesh: Mesh;
  baseColor: Color;
};

const LIGHT = new Color("#e8d7a8");
const DARK = new Color("#3f6b4a");
const HIGHLIGHT = new Color("#f0c14b");
const LEGAL = new Color("#7ec8e3");
const EDGE = new Color("#d7dee8");
const WHITE = new Color("#f4efe4");
const BLACK = new Color("#2b2f36");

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
  return new LineSegments(geometry, new LineBasicMaterial({ color: EDGE }));
}

function pieceGeometry(kind: PieceKind): BufferGeometry {
  if (kind === "pawn") {
    return new SphereGeometry(0.035, 12, 12);
  }
  if (kind === "knight") {
    return new ConeGeometry(0.04, 0.09, 8);
  }
  if (kind === "king") {
    return new CylinderGeometry(0.03, 0.045, 0.11, 10);
  }
  return new CylinderGeometry(0.028, 0.04, 0.08, 10);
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
    const color = (cell.up ? LIGHT : DARK).clone();
    const material = new MeshStandardMaterial({
      color,
      roughness: 0.55,
      metalness: 0.05,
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

export function syncPieces(group: Group, state: GameState): void {
  for (const child of [...group.children]) {
    group.remove(child);
    const mesh = child as Mesh;
    mesh.geometry.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) {
      material.forEach((entry) => entry.dispose());
    } else {
      material.dispose();
    }
  }

  for (const piece of state.pieces) {
    const cell = DEFAULT_TOPOLOGY.byKey.get(cellKey(piece.cell));
    if (!cell) {
      continue;
    }
    const material = new MeshStandardMaterial({
      color: piece.owner === "white" ? WHITE : BLACK,
      roughness: 0.4,
      metalness: 0.15,
    });
    const mesh = new Mesh(pieceGeometry(piece.kind), material);
    const normal = new Vector3(cell.center.x, cell.center.y, cell.center.z).normalize();
    mesh.position.set(cell.center.x, cell.center.y, cell.center.z).add(normal.multiplyScalar(0.06));
    mesh.lookAt(mesh.position.clone().add(normal));
    mesh.userData.cell = piece.cell;
    group.add(mesh);
  }
}

export function formatCell(cell: CellId | null): string {
  if (!cell) {
    return "Selected: none";
  }
  return `Selected: Face ${cell.face} · Cell ${cell.index}`;
}
