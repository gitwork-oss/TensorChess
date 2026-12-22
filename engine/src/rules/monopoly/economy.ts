import { TUNING } from "../../config/tuning.ts";
import { cellKey, opponentOf } from "../../ids.ts";
import type { CellId, GameState, PlayerId } from "../../types.ts";

export function rentFor(state: GameState, owner: PlayerId, cell: CellId): number {
  const faceOwned = Object.entries(state.ownership).filter(
    ([key, value]) => value === owner && key.startsWith(`${cell.face}:`),
  ).length;
  return TUNING.rentBase + faceOwned;
}

export function canBuy(state: GameState, cell: CellId): boolean {
  const owner = state.ownership[cellKey(cell)];
  return owner === null && state.players[state.current].cash >= TUNING.buyPrice;
}

export function buyCell(state: GameState, cell: CellId): GameState {
  if (!canBuy(state, cell)) {
    throw new Error("Cell cannot be bought");
  }
  const player = state.players[state.current];
  return {
    ...state,
    ownership: {
      ...state.ownership,
      [cellKey(cell)]: state.current,
    },
    players: {
      ...state.players,
      [state.current]: {
        ...player,
        cash: player.cash - TUNING.buyPrice,
      },
    },
    events: [
      ...state.events,
      { t: state.ply, kind: "buy", value: TUNING.buyPrice, player: state.current },
    ],
  };
}

export function collectRent(state: GameState, cell: CellId): GameState {
  const owner = state.ownership[cellKey(cell)];
  if (!owner || owner === state.current) {
    return state;
  }

  const rent = rentFor(state, owner, cell);
  const payer = state.players[state.current];
  const payee = state.players[owner];
  const paid = Math.min(payer.cash, rent);
  const bankrupt = payer.cash < rent;

  return {
    ...state,
    players: {
      ...state.players,
      [state.current]: {
        ...payer,
        cash: payer.cash - paid,
        bankrupt: payer.bankrupt || bankrupt,
        rentPaid: payer.rentPaid + paid,
      },
      [owner]: {
        ...payee,
        cash: payee.cash + paid,
      },
    },
    events: [
      ...state.events,
      { t: state.ply, kind: "rent", value: paid, player: state.current },
      ...(bankrupt
        ? [{ t: state.ply, kind: "bankrupt", value: 1, player: state.current }]
        : []),
    ],
  };
}

export function opponentRentTarget(state: GameState, cell: CellId): boolean {
  const owner = state.ownership[cellKey(cell)];
  return owner === opponentOf(state.current);
}
