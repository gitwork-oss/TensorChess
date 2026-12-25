import { describe, expect, it } from "vitest";
import {
  DEFAULT_TOPOLOGY,
  apply,
  createGame,
  legalCommands,
  neighborCells,
  type Command,
  type GameState,
} from "../../engine/src/index.ts";
import {
  CPU_THINK_MS,
  CameraFollowGate,
  MOVE_TRAVEL_MS,
  PLAY_BEAT_MS,
  PRESENTATION_WATCHDOG_MS,
  PlayPresenter,
  cameraFaceForPlay,
  capturedPieces,
  followCellForPlay,
  playerViewFace,
  presentationDuration,
  travelsBetween,
} from "../playPresentation.ts";

function firstMove(state: GameState): Command {
  const move = legalCommands(state).find((command) => command.type === "MovePiece");
  if (!move) {
    throw new Error("expected an opening chess move");
  }
  return move;
}

describe("presentation timing", () => {
  it("uses a human travel beat and snaps when motion is reduced", () => {
    const move = firstMove(createGame());
    expect(presentationDuration(move, false)).toBe(MOVE_TRAVEL_MS);
    expect(presentationDuration({ type: "SkipBuy" }, false)).toBe(PLAY_BEAT_MS);
    expect(presentationDuration(move, true)).toBe(0);
    expect(CPU_THINK_MS).toBeGreaterThan(MOVE_TRAVEL_MS);
    expect(PRESENTATION_WATCHDOG_MS).toBeGreaterThan(MOVE_TRAVEL_MS);
  });
});

describe("presentation watchdog", () => {
  it("clears a presenter that never finishes sampling", () => {
    const presenter = new PlayPresenter();
    const start = createGame();
    const move = firstMove(start);
    const next = apply(start, move);
    const now = 10_000;
    presenter.start(start, next, move, now, false);
    expect(presenter.busy).toBe(true);
    const stalled = now + PRESENTATION_WATCHDOG_MS + 100;
    const sample = presenter.sample(stalled);
    expect(sample.done).toBe(true);
    expect(presenter.busy).toBe(false);
  });
});

describe("follow targets", () => {
  it("follows a chess destination, a bought cell, and a twisted piece", () => {
    const start = createGame();
    const move = firstMove(start);
    if (move.type !== "MovePiece") {
      throw new Error("expected MovePiece");
    }
    const afterMove = apply(start, move);
    expect(followCellForPlay(start, afterMove, move)).toEqual(move.to);

    const buyState: GameState = {
      ...afterMove,
      phase: "buy",
      pendingBuy: move.to,
    };
    const buy = legalCommands(buyState).find((command) => command.type === "BuyCell");
    if (!buy || buy.type !== "BuyCell") {
      throw new Error("expected a buy command");
    }
    const bought = apply(buyState, buy);
    expect(followCellForPlay(buyState, bought, buy)).toEqual(buy.cell);

    const twistState: GameState = { ...afterMove, phase: "twist", pendingBuy: null };
    const twist = legalCommands(twistState).find((command) => command.type === "TwistVertex");
    if (!twist || twist.type !== "TwistVertex") {
      throw new Error("expected a twist command");
    }
    const twisted = apply(twistState, twist);
    const follow = followCellForPlay(twistState, twisted, twist);
    expect(follow).not.toBeNull();
    expect(travelsBetween(twistState, twisted).length).toBeGreaterThan(0);
    expect(cameraFaceForPlay(twistState, twisted, twist)).toBe(playerViewFace(twisted, "black"));
  });

  it("leaves the camera still on a skip that does not end the turn", () => {
    const start = createGame();
    const buyCell = start.pieces[0]?.cell;
    if (!buyCell) {
      throw new Error("opening position is missing a piece");
    }
    const buyState: GameState = { ...start, phase: "buy", pendingBuy: buyCell };
    const skipped = apply(buyState, { type: "SkipBuy" });
    expect(followCellForPlay(buyState, skipped, { type: "SkipBuy" })).toBeNull();
    expect(cameraFaceForPlay(buyState, skipped, { type: "SkipBuy" })).toBeNull();
  });

  it("puts the next player in view after a turn ends", () => {
    const start = createGame();
    expect(playerViewFace(start, "white")).toBe(0);
    expect(playerViewFace(start, "black")).toBe(1);
    const twistState: GameState = { ...start, phase: "twist", pendingBuy: null };
    const skipped = apply(twistState, { type: "SkipTwist" });
    expect(skipped.current).toBe("black");
    expect(followCellForPlay(twistState, skipped, { type: "SkipTwist" })).toBeNull();
    expect(cameraFaceForPlay(twistState, skipped, { type: "SkipTwist" })).toBe(1);
  });

  it("looks at the face that holds most of a player's pieces", () => {
    const start = createGame();
    const moved: GameState = {
      ...start,
      pieces: start.pieces.map((piece) =>
        piece.owner === "black" ? { ...piece, cell: { face: 2, index: piece.cell.index } } : piece,
      ),
    };
    expect(playerViewFace(moved, "black")).toBe(2);
    expect(() => playerViewFace(start, "gold" as "white")).toThrow(/unknown player seat/);
  });
});

describe("PlayPresenter", () => {
  it("slides a moved piece and holds a capture until arrival", () => {
    const start = createGame();
    const move = firstMove(start);
    if (move.type !== "MovePiece") {
      throw new Error("expected MovePiece");
    }
    const next = apply(start, move);
    const presenter = new PlayPresenter();
    presenter.start(start, next, move, 1000, false);
    expect(presenter.busy).toBe(true);
    const mid = presenter.sample(1000 + MOVE_TRAVEL_MS / 2);
    expect(mid.done).toBe(false);
    expect(mid.followFace).toBe(move.to.face);
    const mover = next.pieces.find((piece) => piece.cell.face === move.to.face && piece.cell.index === move.to.index);
    if (!mover) {
      throw new Error("moved piece missing");
    }
    expect(mid.poses.get(mover.id)).toBeDefined();
    const end = presenter.sample(1000 + MOVE_TRAVEL_MS);
    expect(end.done).toBe(true);
    expect(presenter.busy).toBe(false);
  });

  it("holds a captured piece until the mover arrives", () => {
    const start = createGame();
    const mover = start.pieces.find((piece) => piece.owner === "white" && piece.kind === "pawn");
    const victim = start.pieces.find((piece) => piece.owner === "black" && piece.kind === "pawn");
    if (!mover || !victim) {
      throw new Error("missing pawns for capture");
    }
    const neighbor = neighborCells(DEFAULT_TOPOLOGY, mover.cell)[0];
    if (!neighbor) {
      throw new Error("white pawn has no neighboring cell");
    }
    const capturedCell = { face: neighbor.face, index: neighbor.index };
    const previous: GameState = {
      ...start,
      pieces: start.pieces.map((piece) =>
        piece.id === victim.id ? { ...piece, cell: capturedCell } : piece,
      ),
    };
    const next: GameState = {
      ...previous,
      pieces: previous.pieces
        .filter((piece) => piece.id !== victim.id)
        .map((piece) => (piece.id === mover.id ? { ...piece, cell: capturedCell } : piece)),
      lastMove: { from: mover.cell, to: capturedCell },
    };
    expect(capturedPieces(previous, next).map((piece) => piece.id)).toEqual([victim.id]);
    const presenter = new PlayPresenter();
    presenter.start(previous, next, { type: "MovePiece", from: mover.cell, to: capturedCell }, 0, false);
    const mid = presenter.sample(MOVE_TRAVEL_MS / 2);
    expect(mid.heldCaptures.map((piece) => piece.id)).toEqual([victim.id]);
    const end = presenter.sample(MOVE_TRAVEL_MS);
    expect(end.heldCaptures).toEqual([]);
  });

  it("snaps immediately under reduced motion", () => {
    const start = createGame();
    const move = firstMove(start);
    const next = apply(start, move);
    const presenter = new PlayPresenter();
    presenter.start(start, next, move, 0, true);
    expect(presenter.busy).toBe(false);
    expect(presenter.followTarget).toBe(move.type === "MovePiece" ? move.to.face : null);
  });
});

describe("CameraFollowGate", () => {
  it("yields to a drag until the next play", () => {
    const gate = new CameraFollowGate();
    gate.start(0);
    expect(gate.active).toBe(true);
    gate.yieldToUser();
    expect(gate.active).toBe(false);
    gate.start(1);
    expect(gate.active).toBe(true);
    gate.start(null);
    expect(gate.active).toBe(false);
  });
});
