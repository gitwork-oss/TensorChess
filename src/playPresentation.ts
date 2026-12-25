import {
  cellKey,
  type CellId,
  type Command,
  type GameState,
  type Piece,
  type PlayerId,
} from "../engine/src/index.ts";
import { cellPose, travelPose, type PiecePose } from "./pieceMotion.ts";

export const CPU_THINK_MS = 1100;
export const MOVE_TRAVEL_MS = 700;
export const PLAY_BEAT_MS = 550;
export const ORACLE_STEP_MS = 450;
export const CPU_POLL_MS = 50;
export const PRESENTATION_WATCHDOG_MS = MOVE_TRAVEL_MS + 450;

export type PieceTravel = {
  pieceId: string;
  from: CellId;
  to: CellId;
};

export type PresentationSample = {
  poses: Map<string, PiecePose>;
  heldCaptures: Piece[];
  followFace: number | null;
  progress: number;
  done: boolean;
};

export function presentationDuration(command: Command, reducedMotion: boolean): number {
  if (reducedMotion) {
    return 0;
  }
  if (command.type === "MovePiece") {
    return MOVE_TRAVEL_MS;
  }
  return PLAY_BEAT_MS;
}

export function followCellForPlay(
  previous: GameState,
  next: GameState,
  command: Command,
): CellId | null {
  if (command.type === "MovePiece") {
    return command.to;
  }
  if (command.type === "BuyCell") {
    return command.cell;
  }
  if (command.type === "TwistVertex") {
    const moved = next.pieces.find((piece) => {
      const before = previous.pieces.find((entry) => entry.id === piece.id);
      return before !== undefined && cellKey(before.cell) !== cellKey(piece.cell);
    });
    return moved?.cell ?? next.lastMove?.to ?? null;
  }
  if (next.pendingBuy) {
    return next.pendingBuy;
  }
  return null;
}

export function homeFaceFor(player: PlayerId): number {
  if (player === "white") {
    return 0;
  }
  if (player === "black") {
    return 1;
  }
  throw new Error(`unknown player seat: ${player}`);
}

export function playerViewFace(state: GameState, player: PlayerId): number {
  const home = homeFaceFor(player);
  const counts = [0, 0, 0, 0];
  let total = 0;
  for (const piece of state.pieces) {
    if (piece.owner !== player) {
      continue;
    }
    const face = piece.cell.face;
    if (face !== 0 && face !== 1 && face !== 2 && face !== 3) {
      throw new Error(`unknown tetrahedron face: ${face}`);
    }
    counts[face] += 1;
    total += 1;
  }
  if (total === 0) {
    return home;
  }
  let best = home;
  let bestCount = counts[home] ?? 0;
  for (let face = 0; face < 4; face += 1) {
    const count = counts[face] ?? 0;
    if (count > bestCount) {
      best = face;
      bestCount = count;
    }
  }
  return best;
}

export function cameraFaceForPlay(
  previous: GameState,
  next: GameState,
  command: Command,
): number | null {
  if (next.phase !== "ended" && previous.current !== next.current) {
    return playerViewFace(next, next.current);
  }
  return followCellForPlay(previous, next, command)?.face ?? null;
}

export function travelsBetween(previous: GameState, next: GameState): PieceTravel[] {
  const before = new Map(previous.pieces.map((piece) => [piece.id, piece]));
  const travels: PieceTravel[] = [];
  for (const piece of next.pieces) {
    const prior = before.get(piece.id);
    if (!prior) {
      throw new Error(`piece ${piece.id} appeared without a source cell`);
    }
    if (cellKey(prior.cell) !== cellKey(piece.cell)) {
      travels.push({ pieceId: piece.id, from: prior.cell, to: piece.cell });
    }
  }
  return travels;
}

export function capturedPieces(previous: GameState, next: GameState): Piece[] {
  const remaining = new Set(next.pieces.map((piece) => piece.id));
  return previous.pieces.filter((piece) => !remaining.has(piece.id));
}

export class CameraFollowGate {
  private following = false;

  start(face: number | null): void {
    this.following = face !== null;
  }

  yieldToUser(): void {
    this.following = false;
  }

  get active(): boolean {
    return this.following;
  }
}

export class PlayPresenter {
  private previous: GameState | null = null;
  private next: GameState | null = null;
  private command: Command | null = null;
  private travels: PieceTravel[] = [];
  private captures: Piece[] = [];
  private followFace: number | null = null;
  private startedAt = 0;
  private duration = 0;
  private running = false;

  get busy(): boolean {
    return this.running;
  }

  get followTarget(): number | null {
    return this.followFace;
  }

  start(
    previous: GameState,
    next: GameState,
    command: Command,
    now: number,
    reducedMotion: boolean,
  ): void {
    if (!Number.isFinite(now)) {
      throw new Error("presentation clock must be a finite number");
    }
    this.previous = previous;
    this.next = next;
    this.command = command;
    this.travels = travelsBetween(previous, next);
    this.captures = capturedPieces(previous, next);
    this.followFace = cameraFaceForPlay(previous, next, command);
    this.startedAt = now;
    this.duration = presentationDuration(command, reducedMotion);
    this.running = this.duration > 0;
  }

  clear(): void {
    this.previous = null;
    this.next = null;
    this.command = null;
    this.travels = [];
    this.captures = [];
    this.followFace = null;
    this.startedAt = 0;
    this.duration = 0;
    this.running = false;
  }

  sample(now: number): PresentationSample {
    if (!this.running || !this.previous || !this.next || !this.command) {
      return {
        poses: new Map(),
        heldCaptures: [],
        followFace: null,
        progress: 1,
        done: true,
      };
    }
    if (!Number.isFinite(now)) {
      throw new Error("presentation clock must be a finite number");
    }
    const raw = this.duration === 0 ? 1 : (now - this.startedAt) / this.duration;
    const progress = Math.min(1, Math.max(0, raw));
    const poses = new Map<string, PiecePose>();
    const travelById = new Map(this.travels.map((travel) => [travel.pieceId, travel]));

    for (const piece of this.next.pieces) {
      const travel = travelById.get(piece.id);
      if (!travel) {
        poses.set(piece.id, cellPose(piece.cell));
        continue;
      }
      poses.set(piece.id, travelPose(cellPose(travel.from), cellPose(travel.to), progress));
    }

    const done = progress >= 1;
    const heldCaptures = done ? [] : this.captures;
    for (const captured of heldCaptures) {
      poses.set(captured.id, cellPose(captured.cell));
    }

    if (done) {
      this.running = false;
    }

    return {
      poses,
      heldCaptures,
      followFace: this.followFace,
      progress,
      done,
    };
  }
}
