import { omegabetAt } from "./catalog.ts";
import { RANK_TUNING } from "./config/tuning.ts";
import { clamp } from "./math.ts";
import type { RankCard, RankSignals } from "./types.ts";

export function playerPower(signals: RankSignals): number {
  const w = RANK_TUNING.weights;
  return (
    signals.lifeScore +
    signals.love * w.love +
    signals.loyalty * w.loyalty +
    signals.respect * w.respect -
    signals.hate * w.hate -
    signals.fear * w.fear -
    signals.jealousy * w.jealousy
  );
}

export function omegaFromPower(power: number): number {
  const span = RANK_TUNING.powerCeil - RANK_TUNING.powerFloor;
  const normalized = clamp((power - RANK_TUNING.powerFloor) / span, 0, 1);
  const omega = Math.round(
    RANK_TUNING.minOmega + normalized * (RANK_TUNING.maxOmega - RANK_TUNING.minOmega),
  );
  return clamp(omega, RANK_TUNING.minOmega, RANK_TUNING.maxOmega);
}

export function rankPlayer(signals: RankSignals): RankCard {
  const power = playerPower(signals);
  const omega = omegaFromPower(power);
  return {
    id: signals.id,
    power,
    omega,
    bet: omegabetAt(omega),
    place: 1,
  };
}

export function rankPlayers(signals: RankSignals[]): RankCard[] {
  return signals
    .map(rankPlayer)
    .sort((left, right) => right.omega - left.omega || right.power - left.power)
    .map((card, index) => ({ ...card, place: index + 1 }));
}
