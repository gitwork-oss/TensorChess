import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
  type Material,
} from "three";
import type { PieceKind, PlayerId } from "../engine/src/index.ts";
import { THEME } from "./theme.ts";

function materialFor(owner: PlayerId): MeshStandardMaterial {
  const white = owner === "white";
  return new MeshStandardMaterial({
    color: white ? THEME.whitePiece : THEME.blackPiece,
    roughness: white ? 0.32 : 0.38,
    metalness: white ? 0.06 : 0.18,
    emissive: white ? 0xf4f4f5 : 0x18181b,
    emissiveIntensity: white ? 0.1 : 0.08,
  });
}

function lathe(points: Array<[number, number]>, material: MeshStandardMaterial): Mesh {
  const geometry = new LatheGeometry(
    points.map(([radius, height]) => new Vector2(radius, height)),
    20,
  );
  return new Mesh(geometry, material);
}

function addBase(group: Group, material: MeshStandardMaterial, radius: number): void {
  group.add(
    lathe(
      [
        [0, 0],
        [radius, 0],
        [radius, 0.045],
        [radius * 0.7, 0.075],
        [radius * 0.38, 0.1],
      ],
      material,
    ),
  );
}

function pawn(material: MeshStandardMaterial): Group {
  const group = new Group();
  addBase(group, material, 0.18);
  group.add(
    lathe(
      [
        [0.08, 0.1],
        [0.055, 0.22],
        [0.085, 0.3],
        [0.045, 0.35],
      ],
      material,
    ),
  );
  const head = new Mesh(new SphereGeometry(0.095, 16, 14), material);
  head.position.y = 0.44;
  group.add(head);
  return group;
}

function rook(material: MeshStandardMaterial): Group {
  const group = new Group();
  addBase(group, material, 0.2);
  const tower = new Mesh(new CylinderGeometry(0.11, 0.13, 0.4, 12), material);
  tower.position.y = 0.3;
  group.add(tower);
  const crown = new Mesh(new CylinderGeometry(0.15, 0.15, 0.07, 12), material);
  crown.position.y = 0.52;
  group.add(crown);
  for (let i = 0; i < 4; i += 1) {
    const merlon = new Mesh(new BoxGeometry(0.07, 0.09, 0.07), material);
    const angle = (i / 4) * Math.PI * 2;
    merlon.position.set(Math.cos(angle) * 0.11, 0.59, Math.sin(angle) * 0.11);
    group.add(merlon);
  }
  return group;
}

function knight(material: MeshStandardMaterial): Group {
  const group = new Group();
  addBase(group, material, 0.19);
  const chest = new Mesh(new CylinderGeometry(0.07, 0.1, 0.22, 10), material);
  chest.position.set(0, 0.22, -0.02);
  group.add(chest);

  const neck = new Mesh(new BoxGeometry(0.09, 0.22, 0.1), material);
  neck.position.set(0.01, 0.38, 0.03);
  neck.rotation.x = -0.45;
  group.add(neck);

  const head = new Mesh(new BoxGeometry(0.1, 0.1, 0.22), material);
  head.position.set(0.01, 0.48, 0.1);
  head.rotation.x = -0.2;
  group.add(head);

  const snout = new Mesh(new BoxGeometry(0.08, 0.07, 0.1), material);
  snout.position.set(0.01, 0.43, 0.22);
  group.add(snout);

  const ear = new Mesh(new ConeGeometry(0.03, 0.09, 8), material);
  ear.position.set(0.01, 0.56, 0.04);
  group.add(ear);
  return group;
}

function bishop(material: MeshStandardMaterial): Group {
  const group = new Group();
  addBase(group, material, 0.18);
  group.add(
    lathe(
      [
        [0.08, 0.1],
        [0.055, 0.28],
        [0.1, 0.4],
        [0.07, 0.5],
        [0.015, 0.64],
        [0, 0.68],
      ],
      material,
    ),
  );
  const tip = new Mesh(new SphereGeometry(0.032, 10, 10), material);
  tip.position.y = 0.7;
  group.add(tip);
  return group;
}

function queen(material: MeshStandardMaterial): Group {
  const group = new Group();
  addBase(group, material, 0.2);
  group.add(
    lathe(
      [
        [0.09, 0.1],
        [0.06, 0.32],
        [0.11, 0.46],
        [0.07, 0.56],
        [0.12, 0.62],
      ],
      material,
    ),
  );
  for (let i = 0; i < 5; i += 1) {
    const point = new Mesh(new ConeGeometry(0.028, 0.1, 8), material);
    const angle = (i / 5) * Math.PI * 2;
    point.position.set(Math.cos(angle) * 0.08, 0.7, Math.sin(angle) * 0.08);
    group.add(point);
  }
  const jewel = new Mesh(new SphereGeometry(0.04, 12, 12), material);
  jewel.position.y = 0.76;
  group.add(jewel);
  return group;
}

function king(material: MeshStandardMaterial): Group {
  const group = new Group();
  addBase(group, material, 0.21);
  group.add(
    lathe(
      [
        [0.1, 0.1],
        [0.065, 0.36],
        [0.11, 0.5],
        [0.07, 0.62],
        [0.1, 0.68],
      ],
      material,
    ),
  );
  const upright = new Mesh(new BoxGeometry(0.032, 0.18, 0.032), material);
  upright.position.y = 0.8;
  group.add(upright);
  const crossbar = new Mesh(new BoxGeometry(0.13, 0.032, 0.032), material);
  crossbar.position.y = 0.82;
  group.add(crossbar);
  return group;
}

const BUILDERS: Record<PieceKind, (material: MeshStandardMaterial) => Group> = {
  pawn,
  rook,
  knight,
  bishop,
  queen,
  king,
};

export function createPieceMesh(kind: PieceKind, owner: PlayerId): Group {
  const piece = BUILDERS[kind](materialFor(owner));
  piece.scale.setScalar(0.24);
  return piece;
}

export function disposeObject(root: Group): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh)) {
      return;
    }
    child.geometry.dispose();
    const material = child.material;
    if (Array.isArray(material)) {
      material.forEach((entry: Material) => entry.dispose());
    } else {
      material.dispose();
    }
  });
}
