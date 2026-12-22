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
  Vector3,
} from "three";

export const FACE_DIVISIONS = 8;

export type CellId = {
  face: number;
  index: number;
};

export type BoardCell = CellId & {
  mesh: Mesh;
  baseColor: Color;
};

const LIGHT = new Color("#e8d7a8");
const DARK = new Color("#3f6b4a");
const HIGHLIGHT = new Color("#f0c14b");
const EDGE = new Color("#d7dee8");

const TETRA_VERTICES = [
  new Vector3(1, 1, 1),
  new Vector3(1, -1, -1),
  new Vector3(-1, 1, -1),
  new Vector3(-1, -1, 1),
].map((vertex) => vertex.normalize());

const FACE_VERTEX_INDEXES: Array<[number, number, number]> = [
  [1, 2, 3],
  [0, 3, 2],
  [0, 1, 3],
  [0, 2, 1],
];

function barycentricPoint(
  a: Vector3,
  b: Vector3,
  c: Vector3,
  n: number,
  i: number,
  j: number,
): Vector3 {
  const k = n - i - j;
  return new Vector3()
    .addScaledVector(a, k)
    .addScaledVector(b, i)
    .addScaledVector(c, j)
    .multiplyScalar(1 / n);
}

function orientFaceOutward(
  a: Vector3,
  b: Vector3,
  c: Vector3,
): [Vector3, Vector3, Vector3] {
  const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a));
  if (normal.dot(a) < 0) {
    return [a, c, b];
  }
  return [a, b, c];
}

function insetTriangle(a: Vector3, b: Vector3, c: Vector3, amount: number): [Vector3, Vector3, Vector3] {
  const centroid = new Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
  return [
    a.clone().lerp(centroid, amount),
    b.clone().lerp(centroid, amount),
    c.clone().lerp(centroid, amount),
  ];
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

function createCellMesh(
  a: Vector3,
  b: Vector3,
  c: Vector3,
  color: Color,
  cell: CellId,
): Mesh {
  const material = new MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.05,
    side: DoubleSide,
    flatShading: true,
  });
  const mesh = new Mesh(triangleGeometry(a, b, c), material);
  mesh.userData.cell = cell;
  return mesh;
}

function createEdgeLines(): LineSegments {
  const positions: number[] = [];
  for (let i = 0; i < TETRA_VERTICES.length; i += 1) {
    for (let j = i + 1; j < TETRA_VERTICES.length; j += 1) {
      const start = TETRA_VERTICES[i];
      const end = TETRA_VERTICES[j];
      positions.push(start.x, start.y, start.z, end.x, end.y, end.z);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return new LineSegments(
    geometry,
    new LineBasicMaterial({ color: EDGE }),
  );
}

export function createTetrahedralBoard(divisions = FACE_DIVISIONS): {
  group: Group;
  cells: BoardCell[];
} {
  const group = new Group();
  const cells: BoardCell[] = [];

  FACE_VERTEX_INDEXES.forEach((indexes, face) => {
    const [a, b, c] = orientFaceOutward(
      TETRA_VERTICES[indexes[0]],
      TETRA_VERTICES[indexes[1]],
      TETRA_VERTICES[indexes[2]],
    );

    let index = 0;

    for (let i = 0; i < divisions; i += 1) {
      for (let j = 0; j < divisions - i; j += 1) {
        const up = insetTriangle(
          barycentricPoint(a, b, c, divisions, i, j),
          barycentricPoint(a, b, c, divisions, i + 1, j),
          barycentricPoint(a, b, c, divisions, i, j + 1),
          0.06,
        );
        const upColor = LIGHT.clone();
        const upMesh = createCellMesh(up[0], up[1], up[2], upColor, { face, index });
        group.add(upMesh);
        cells.push({ face, index, mesh: upMesh, baseColor: upColor });
        index += 1;

        if (i + j < divisions - 1) {
          const down = insetTriangle(
            barycentricPoint(a, b, c, divisions, i + 1, j),
            barycentricPoint(a, b, c, divisions, i + 1, j + 1),
            barycentricPoint(a, b, c, divisions, i, j + 1),
            0.06,
          );
          const downColor = DARK.clone();
          const downMesh = createCellMesh(down[0], down[1], down[2], downColor, {
            face,
            index,
          });
          group.add(downMesh);
          cells.push({ face, index, mesh: downMesh, baseColor: downColor });
          index += 1;
        }
      }
    }
  });

  group.add(createEdgeLines());
  return { group, cells };
}

export function setHighlightedCell(cells: BoardCell[], selected: CellId | null): void {
  for (const cell of cells) {
    const material = cell.mesh.material as MeshStandardMaterial;
    const isSelected =
      selected !== null && cell.face === selected.face && cell.index === selected.index;
    material.color.copy(isSelected ? HIGHLIGHT : cell.baseColor);
    material.emissive.copy(isSelected ? HIGHLIGHT : new Color(0x000000));
    material.emissiveIntensity = isSelected ? 0.35 : 0;
  }
}

export function formatCell(cell: CellId | null): string {
  if (!cell) {
    return "Selected: none";
  }
  return `Selected: Face ${cell.face} · Cell ${cell.index}`;
}
