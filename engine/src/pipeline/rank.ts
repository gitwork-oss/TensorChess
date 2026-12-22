import { rankPlayers, type RankCard, type RankSignals } from "../../../rank/src/index.ts";
import type { GameState, PlayerId } from "../types.ts";

export function signalsFromGame(state: GameState, player: PlayerId): RankSignals {
  const affect = state.players[player].affect;
  return {
    id: player,
    lifeScore: state.scores[player],
    love: affect.love,
    hate: affect.hate,
    loyalty: affect.loyalty,
    jealousy: affect.jealousy,
    respect: affect.respect,
    fear: affect.fear,
  };
}

export function rankGame(state: GameState): RankCard[] {
  return rankPlayers([
    signalsFromGame(state, "white"),
    signalsFromGame(state, "black"),
  ]);
}
