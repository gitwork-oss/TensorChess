import { FACE_COUNT, LAYERS, TUNING } from "../config/tuning.ts";
import { createDefaultRegistry } from "../equations/catalog.ts";
import { opponentOf } from "../ids.ts";
import type { GameState, PlayerId, ScoreBreakdown } from "../types.ts";

const registry = createDefaultRegistry();

function playerEvents(state: GameState, player: PlayerId) {
  return state.events
    .filter((event) => event.player === player)
    .map((event) => ({ t: event.t, kind: event.kind, value: event.value }));
}

export function refreshAffect(state: GameState): GameState {
  const players = { ...state.players };

  for (const player of ["white", "black"] as const) {
    const events = playerEvents(state, player);
    const t = state.ply;
    const love = registry.evaluate("affect.love", { t, params: {}, events }).value;
    const hate = registry.evaluate("affect.hate", { t, params: {}, events }).value;
    const loyalty = registry.evaluate("affect.loyalty", {
      t,
      params: { L: love, H: hate },
      events,
    }).value;
    const opponent = state.players[opponentOf(player)];
    const uncertainty = 1 + Math.abs(opponent.cash - players[player].cash) / 80;
    const jealousy = registry.evaluate("affect.jealousy", {
      t,
      params: {
        L: love,
        U: uncertainty,
        T: Math.max(0.4, players[player].affect.respect / 70),
        S: Math.max(0.4, love / 80),
      },
      events,
    }).value;
    const respect = registry.evaluate("affect.respect", { t, params: {}, events }).value;
    const threatened = state.pieces.some(
      (piece) => piece.owner === player && piece.kind === "king",
    )
      ? 1
      : 2;
    const fear = registry.evaluate("affect.fear", {
      t,
      params: {
        V: threatened,
        U: uncertainty,
        I: 1 + hate / 40,
        C: Math.max(0.5, loyalty / 50),
      },
      events,
    }).value;

    players[player] = {
      ...players[player],
      affect: { love, hate, loyalty, jealousy, respect, fear },
    };
  }

  return { ...state, players };
}

export function scorePlayer(state: GameState, player: PlayerId): ScoreBreakdown {
  const affect = state.players[player].affect;
  const coherence = [0, 0, 0, 0] as [number, number, number, number];

  for (let face = 0; face < FACE_COUNT; face += 1) {
    const presence = state.pieces.filter(
      (piece) => piece.owner === player && piece.cell.face === face,
    ).length;
    const owned = Object.entries(state.ownership).filter(
      ([key, owner]) => owner === player && key.startsWith(`${face}:`),
    ).length;
    const layerWeight = 0.85 + face * 0.08;
    coherence[face] =
      layerWeight *
      (presence * TUNING.score.presence +
        owned * 0.35 +
        affect.love * TUNING.score.love +
        affect.loyalty * TUNING.score.loyalty +
        affect.respect * TUNING.score.respect -
        affect.hate * TUNING.score.hate -
        affect.fear * TUNING.score.fear);
  }

  const conflict =
    state.players[player].captures * TUNING.score.captureConflict +
    state.players[player].rentPaid * TUNING.score.rentConflict * 0.05 +
    (state.players[player].bankrupt ? TUNING.score.bankruptConflict : 0) +
    affect.jealousy * TUNING.score.jealousyConflict;

  const total = coherence.reduce((sum, value) => sum + value, 0) - conflict;
  return { coherence, conflict, total };
}

export function refreshScores(state: GameState): GameState {
  const withAffect = refreshAffect(state);
  return {
    ...withAffect,
    scores: {
      white: scorePlayer(withAffect, "white").total,
      black: scorePlayer(withAffect, "black").total,
    },
  };
}

export function pickWinner(state: GameState): GameState["winner"] {
  if (state.scores.white === state.scores.black) {
    return "draw";
  }
  return state.scores.white > state.scores.black ? "white" : "black";
}

export function layerName(face: number): string {
  return LAYERS[face] ?? `face-${face}`;
}
