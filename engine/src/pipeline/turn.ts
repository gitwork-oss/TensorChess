import { TUNING } from "../config/tuning.ts";
import { opponentOf, sameCell } from "../ids.ts";
import { legalMovesFor } from "../rules/chess/moves.ts";
import { isLegalMove } from "../rules/chess/moves.ts";
import { buyCell, canBuy, collectRent } from "../rules/monopoly/economy.ts";
import { applyPayday, pieceAt } from "../state/createGame.ts";
import { applyTwist } from "../topology/twist.ts";
import type { CellId, Command, GameState } from "../types.ts";
import { pickWinner, refreshScores } from "./score.ts";

function finishTurn(state: GameState): GameState {
  const ply = state.ply + 1;
  const nextPlayer = opponentOf(state.current);
  const turn = nextPlayer === "white" ? state.turn + 1 : state.turn;
  let next: GameState = {
    ...state,
    ply,
    turn,
    current: nextPlayer,
    phase: "chess",
    pendingBuy: null,
  };

  next = applyPayday(next);
  next = refreshScores(next);

  if (ply >= TUNING.turnLimit) {
    return {
      ...next,
      phase: "ended",
      winner: pickWinner(next),
    };
  }

  return next;
}

function afterLanding(state: GameState, to: CellId): GameState {
  const next = collectRent(state, to);
  if (canBuy(next, to)) {
    return refreshScores({
      ...next,
      phase: "buy",
      pendingBuy: to,
    });
  }
  return refreshScores({
    ...next,
    phase: "twist",
    pendingBuy: null,
  });
}

export function apply(state: GameState, command: Command): GameState {
  if (state.phase === "ended") {
    throw new Error("Game is already over");
  }

  if (command.type === "MovePiece") {
    if (state.phase !== "chess") {
      throw new Error("Chess moves are only legal in the chess phase");
    }
    if (!isLegalMove(state, command.from, command.to)) {
      throw new Error("Illegal chess move");
    }

    const mover = pieceAt(state, command.from);
    if (!mover) {
      throw new Error("No piece on the source cell");
    }
    const captured = pieceAt(state, command.to);
    const pieces = state.pieces
      .filter((piece) => !captured || piece.id !== captured.id)
      .map((piece) => (piece.id === mover.id ? { ...piece, cell: command.to } : piece));

    const next: GameState = {
      ...state,
      pieces,
      lastMove: { from: command.from, to: command.to },
      players: captured
        ? {
            ...state.players,
            [state.current]: {
              ...state.players[state.current],
              captures: state.players[state.current].captures + 1,
            },
          }
        : state.players,
      events: captured
        ? [
            ...state.events,
            { t: state.ply, kind: "capture", value: 1, player: state.current },
            { t: state.ply, kind: "capture", value: 1, player: captured.owner },
          ]
        : state.events,
    };

    return afterLanding(next, command.to);
  }

  if (command.type === "BuyCell") {
    if (state.phase !== "buy" || !state.pendingBuy || !sameCell(state.pendingBuy, command.cell)) {
      throw new Error("Buy is not available for that cell");
    }
    const bought = buyCell(state, command.cell);
    return refreshScores({
      ...bought,
      phase: "twist",
      pendingBuy: null,
    });
  }

  if (command.type === "SkipBuy") {
    if (state.phase !== "buy") {
      throw new Error("Skip buy is only legal in the buy phase");
    }
    return refreshScores({
      ...state,
      phase: "twist",
      pendingBuy: null,
    });
  }

  if (command.type === "TwistVertex") {
    if (state.phase !== "twist") {
      throw new Error("Twists are only legal in the twist phase");
    }
    const twisted = applyTwist(state, command.vertex, command.direction);
    return finishTurn({
      ...twisted,
      events: [
        ...twisted.events,
        { t: state.ply, kind: "twist", value: command.vertex + 1, player: state.current },
      ],
    });
  }

  if (command.type === "SkipTwist") {
    if (state.phase !== "twist") {
      throw new Error("Skip twist is only legal in the twist phase");
    }
    return finishTurn(state);
  }

  if (command.type === "SkipChess") {
    if (state.phase !== "chess") {
      throw new Error("Skip chess is only legal in the chess phase");
    }
    if (legalChessCommands(state).length > 0) {
      throw new Error("Chess can be skipped only when no move is legal");
    }
    return refreshScores({
      ...state,
      phase: "twist",
      pendingBuy: null,
    });
  }

  throw new Error("Unknown command");
}

function legalChessCommands(state: GameState): Command[] {
  const commands: Command[] = [];
  for (const piece of state.pieces.filter((candidate) => candidate.owner === state.current)) {
    for (const to of legalMovesFor(state, piece)) {
      commands.push({ type: "MovePiece", from: piece.cell, to });
    }
  }
  return commands;
}

export function legalCommands(state: GameState): Command[] {
  if (state.phase === "ended") {
    return [];
  }

  if (state.phase === "buy" && state.pendingBuy) {
    const commands: Command[] = [{ type: "SkipBuy" }];
    if (canBuy(state, state.pendingBuy)) {
      commands.unshift({ type: "BuyCell", cell: state.pendingBuy });
    }
    return commands;
  }

  if (state.phase === "twist") {
    const commands: Command[] = [{ type: "SkipTwist" }];
    for (let vertex = 0; vertex < 4; vertex += 1) {
      commands.push({ type: "TwistVertex", vertex, direction: 1 });
      commands.push({ type: "TwistVertex", vertex, direction: -1 });
    }
    return commands;
  }

  const commands = legalChessCommands(state);
  return commands.length > 0 ? commands : [{ type: "SkipChess" }];
}
