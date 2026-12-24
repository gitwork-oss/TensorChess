import type { CellId } from "../../engine/src/index.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }
  return value;
}

export function parseCell(value: unknown, label: string): CellId {
  if (!isRecord(value)) {
    throw new Error(`${label} must be a cell`);
  }
  const face = readNumber(value.face, `${label}.face`);
  const index = readNumber(value.index, `${label}.index`);
  if (!Number.isInteger(face) || face < 0 || face > 3) {
    throw new Error(`${label}.face is out of range`);
  }
  if (!Number.isInteger(index) || index < 0 || index > 63) {
    throw new Error(`${label}.index is out of range`);
  }
  return { face, index };
}