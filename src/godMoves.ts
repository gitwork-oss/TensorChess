import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  Group,
  Line,
  LineBasicMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { orientedFaceVertices } from "../engine/src/topology/tetrahedron.ts";
import type { BoardCell } from "./board.ts";
import { faceGod } from "./olympus.ts";

const DURATION_MS = 2600;

type FaceFrame = {
  center: Vector3;
  normal: Vector3;
  tangent: Vector3;
  bitangent: Vector3;
};

function faceFrame(face: number): FaceFrame {
  const [a, b, c] = orientedFaceVertices(face);
  const va = new Vector3(a.x, a.y, a.z);
  const vb = new Vector3(b.x, b.y, b.z);
  const vc = new Vector3(c.x, c.y, c.z);
  const center = va.clone().add(vb).add(vc).multiplyScalar(1 / 3);
  const normal = vb.clone().sub(va).cross(vc.clone().sub(va)).normalize();
  if (normal.dot(va) < 0) {
    normal.negate();
  }
  const tangent = vb.clone().sub(va).normalize();
  const bitangent = normal.clone().cross(tangent).normalize();
  return { center, normal, tangent, bitangent };
}

function ignoreRaycast(): void {
  return;
}

function makeMesh(geometry: BoxGeometry | SphereGeometry | RingGeometry, color: number, opacity: number): Mesh {
  const material = new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
  const mesh = new Mesh(geometry, material);
  mesh.raycast = ignoreRaycast;
  return mesh;
}

function disposeTree(root: Object3D): void {
  root.traverse((child) => {
    if (child instanceof Mesh || child instanceof Line) {
      child.geometry.dispose();
      const material = child.material;
      if (Array.isArray(material)) {
        material.forEach((entry: Material) => entry.dispose());
      } else {
        material.dispose();
      }
    }
  });
}

function setOpacity(object: Object3D, opacity: number): void {
  object.traverse((child) => {
    if (child instanceof Mesh || child instanceof Line) {
      const material = child.material;
      if (!Array.isArray(material) && "opacity" in material) {
        material.opacity = opacity;
      }
    }
  });
}

export class GodSignature {
  readonly group = new Group();
  private startedAt = 0;
  private face = 0;
  private playingMove = false;
  private flash: PointLight | null = null;
  private cells: BoardCell[] = [];
  private slash: Mesh | null = null;
  private bloom: Mesh | null = null;
  private petals: Mesh[] = [];
  private shield: Mesh | null = null;
  private bolt: Line | null = null;
  private frame: FaceFrame | null = null;

  get playing(): boolean {
    return this.playingMove;
  }

  play(face: number, cells: BoardCell[], now: number): void {
    this.stop();
    const god = faceGod(face);
    this.face = face;
    this.cells = cells;
    this.frame = faceFrame(face);
    this.startedAt = now;
    this.playingMove = true;

    const accent = new Color(god.accent).getHex();
    this.flash = new PointLight(accent, 0, 3.2, 1.6);
    this.flash.position.copy(this.frame.center).addScaledVector(this.frame.normal, 0.28);
    this.group.add(this.flash);

    if (god.god === "Ares") {
      this.buildAres();
    } else if (god.god === "Aphrodite") {
      this.buildAphrodite();
    } else if (god.god === "Athena") {
      this.buildAthena();
    } else if (god.god === "Zeus") {
      this.buildZeus();
    } else {
      throw new Error("unknown signature god");
    }
  }

  update(now: number): void {
    if (!this.playingMove || !this.frame || !this.flash) {
      return;
    }
    const t = Math.min(1, Math.max(0, (now - this.startedAt) / DURATION_MS));
    const pulse = Math.sin(t * Math.PI);
    this.flash.intensity = 4.8 * pulse;

    const god = faceGod(this.face).god;
    if (god === "Ares") {
      this.updateAres(t, pulse);
    } else if (god === "Aphrodite") {
      this.updateAphrodite(t, pulse);
    } else if (god === "Athena") {
      this.updateAthena(t, pulse);
    } else if (god === "Zeus") {
      this.updateZeus(t, pulse);
    }

    if (t >= 1) {
      this.stop();
    }
  }

  stop(): void {
    this.restoreCells();
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      disposeTree(child);
    }
    this.playingMove = false;
    this.flash = null;
    this.slash = null;
    this.bloom = null;
    this.petals = [];
    this.shield = null;
    this.bolt = null;
    this.frame = null;
    this.cells = [];
  }

  private buildAres(): void {
    if (!this.frame) {
      throw new Error("Ares signature is missing a face frame");
    }
    this.slash = makeMesh(new BoxGeometry(1.35, 0.035, 0.02), 0xc2413a, 0.95);
    this.slash.position.copy(this.frame.center).addScaledVector(this.frame.normal, 0.04);
    this.slash.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), this.frame.tangent);
    this.group.add(this.slash);
  }

  private buildAphrodite(): void {
    if (!this.frame) {
      throw new Error("Aphrodite signature is missing a face frame");
    }
    this.bloom = makeMesh(new SphereGeometry(0.08, 18, 14), 0xd4788a, 0.7);
    this.bloom.position.copy(this.frame.center).addScaledVector(this.frame.normal, 0.05);
    this.group.add(this.bloom);
    this.petals = [];
    for (let i = 0; i < 12; i += 1) {
      const petal = makeMesh(new SphereGeometry(0.028, 10, 8), 0xf0b4c0, 0.9);
      petal.position.copy(this.frame.center).addScaledVector(this.frame.normal, 0.04);
      this.group.add(petal);
      this.petals.push(petal);
    }
  }

  private buildAthena(): void {
    if (!this.frame) {
      throw new Error("Athena signature is missing a face frame");
    }
    this.shield = makeMesh(new RingGeometry(0.12, 0.2, 32), 0xc9a227, 0.9);
    this.shield.position.copy(this.frame.center).addScaledVector(this.frame.normal, 0.05);
    this.shield.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), this.frame.normal);
    this.group.add(this.shield);
  }

  private buildZeus(): void {
    if (!this.frame) {
      throw new Error("Zeus signature is missing a face frame");
    }
    const start = this.frame.center.clone().addScaledVector(this.frame.normal, 1.15);
    const end = this.frame.center.clone().addScaledVector(this.frame.normal, 0.04);
    const points: number[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i += 1) {
      const along = start.clone().lerp(end, i / steps);
      if (i > 0 && i < steps) {
        const jag = i % 2 === 0 ? 1 : -1;
        along.addScaledVector(this.frame.tangent, 0.07 * jag);
        along.addScaledVector(this.frame.bitangent, 0.05 * -jag);
      }
      points.push(along.x, along.y, along.z);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
    const material = new LineBasicMaterial({
      color: 0xd6e6ff,
      transparent: true,
      opacity: 0.95,
    });
    this.bolt = new Line(geometry, material);
    this.bolt.raycast = ignoreRaycast;
    this.group.add(this.bolt);
  }

  private updateAres(t: number, pulse: number): void {
    if (!this.slash || !this.frame) {
      return;
    }
    const travel = (t - 0.5) * 1.1;
    this.slash.position
      .copy(this.frame.center)
      .addScaledVector(this.frame.normal, 0.04)
      .addScaledVector(this.frame.bitangent, travel);
    setOpacity(this.slash, 0.2 + 0.8 * pulse);
  }

  private updateAphrodite(t: number, pulse: number): void {
    if (!this.bloom || !this.frame) {
      return;
    }
    const scale = 0.6 + t * 3.4;
    this.bloom.scale.setScalar(scale);
    setOpacity(this.bloom, 0.75 * (1 - t));
    this.petals.forEach((petal, index) => {
      const angle = (index / this.petals.length) * Math.PI * 2;
      const radius = 0.04 + t * 0.42;
      petal.position
        .copy(this.frame!.center)
        .addScaledVector(this.frame!.normal, 0.05 + t * 0.18)
        .addScaledVector(this.frame!.tangent, Math.cos(angle) * radius)
        .addScaledVector(this.frame!.bitangent, Math.sin(angle) * radius);
      setOpacity(petal, 0.95 * (1 - t * 0.85));
    });
    void pulse;
  }

  private updateAthena(t: number, pulse: number): void {
    if (!this.shield) {
      return;
    }
    this.shield.scale.setScalar(0.7 + t * 2.2);
    setOpacity(this.shield, 0.95 * pulse);
    for (const cell of this.cells) {
      if (cell.face !== this.face) {
        continue;
      }
      const material = cell.mesh.material;
      if (!(material instanceof MeshStandardMaterial)) {
        continue;
      }
      material.emissive.set(0xc9a227);
      material.emissiveIntensity = 0.55 * pulse;
    }
  }

  private updateZeus(t: number, pulse: number): void {
    if (!this.bolt) {
      return;
    }
    const flicker = t < 0.18 || (t > 0.28 && t < 0.4) || (t > 0.52 && t < 0.7) ? 1 : 0.25;
    setOpacity(this.bolt, flicker * (1 - t * 0.35));
    if (this.flash) {
      this.flash.intensity = 7.2 * pulse * flicker;
    }
  }

  private restoreCells(): void {
    for (const cell of this.cells) {
      if (cell.face !== this.face) {
        continue;
      }
      const material = cell.mesh.material;
      if (!(material instanceof MeshStandardMaterial)) {
        continue;
      }
      material.color.copy(cell.baseColor);
      material.emissive.set(0x000000);
      material.emissiveIntensity = 0;
    }
  }
}
