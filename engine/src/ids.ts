import type { CellId, PlayerId } from "./types.ts";

export function cellKey(cell: CellId): string {
  return `${cell.face}:${cell.index}`;
}

export function parseCellKey(key: string): CellId {
  const [face, index] = key.split(":").map(Number);
  return { face, index };
}

export function opponentOf(player: PlayerId): PlayerId {
  return player === "white" ? "black" : "white";
}

export function sameCell(a: CellId, b: CellId): boolean {
  return a.face === b.face && a.index === b.index;
}
