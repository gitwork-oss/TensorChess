import { apply, legalCommands } from "../../engine/src/pipeline/turn.ts";
import { legalMovesFor } from "../../engine/src/rules/chess/moves.ts";
import { pieceAt } from "../../engine/src/state/createGame.ts";
import type { CellId, Command, GameState } from "../../engine/src/types.ts";

function deterministicCommand(commands: Command[]): Command {
  const sorted = [...commands].sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right)),
  );
  const command = sorted[0];
  if (!command) {
    throw new Error("tutorial expected a legal command");
  }
  return command;
}

export function tutorialPawnFrom(state: GameState): CellId {
  const pawn = state.pieces
    .filter((piece) => piece.owner === "white" && piece.kind === "pawn")
    .sort((left, right) => left.id.localeCompare(right.id))[0];
  if (!pawn) {
    throw new Error("tutorial opening pawn missing");
  }
  return pawn.cell;
}

export function tutorialPawnTo(state: GameState): CellId {
  const from = tutorialPawnFrom(state);
  const pawn = pieceAt(state, from);
  if (!pawn) {
    throw new Error("tutorial pawn missing on opening cell");
  }
  const moves = legalMovesFor(state, pawn).sort(
    (left, right) => left.face - right.face || left.index - right.index,
  );
  const to = moves[0];
  if (!to) {
    throw new Error("tutorial pawn has no legal move");
  }
  return to;
}

export function isTutorialBuyCommand(command: Command): boolean {
  return command.type === "BuyCell" || command.type === "SkipBuy";
}

export function isTutorialTwistCommand(command: Command): boolean {
  return command.type === "SkipTwist" || command.type === "TwistVertex";
}

export function opponentTurnCommands(state: GameState): Command[] {
  if (state.current !== "black") {
    return [];
  }
  let cursor = state;
  const commands: Command[] = [];
  while (cursor.current === "black" && cursor.phase !== "ended") {
    const command = deterministicCommand(legalCommands(cursor));
    commands.push(command);
    cursor = apply(cursor, command);
    if (commands.length > 40) {
      throw new Error("tutorial opponent turn exceeded command limit");
    }
  }
  if (cursor.current !== "white") {
    throw new Error("tutorial opponent turn did not return to white");
  }
  return commands;
}

export function stateAfterPlayerOpening(state: GameState): GameState {
  const from = tutorialPawnFrom(state);
  const to = tutorialPawnTo(state);
  let cursor = apply(state, { type: "MovePiece", from, to });
  const buyOrSkip = deterministicCommand(
    legalCommands(cursor).filter((command) => isTutorialBuyCommand(command)),
  );
  cursor = apply(cursor, buyOrSkip);
  const twistOrSkip = deterministicCommand(
    legalCommands(cursor).filter((command) => isTutorialTwistCommand(command)),
  );
  return apply(cursor, twistOrSkip);
}

export function replayPlayerOpeningBeat(state: GameState): {
  move: Command;
  buyOrSkip: Command;
  twistOrSkip: Command;
  afterOpponent: GameState;
} {
  const from = tutorialPawnFrom(state);
  const to = tutorialPawnTo(state);
  let cursor = apply(state, { type: "MovePiece", from, to });
  const buyOrSkip = deterministicCommand(
    legalCommands(cursor).filter((command) => isTutorialBuyCommand(command)),
  );
  cursor = apply(cursor, buyOrSkip);
  const twistOrSkip = deterministicCommand(
    legalCommands(cursor).filter((command) => isTutorialTwistCommand(command)),
  );
  cursor = apply(cursor, twistOrSkip);
  const opponent = opponentTurnCommands(cursor);
  for (const command of opponent) {
    cursor = apply(cursor, command);
  }
  return {
    move: { type: "MovePiece", from, to },
    buyOrSkip,
    twistOrSkip,
    afterOpponent: cursor,
  };
}