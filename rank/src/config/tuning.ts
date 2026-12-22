export const RANK_TUNING = {
  minOmega: 1,
  maxOmega: 52,
  powerFloor: 20,
  powerCeil: 80,
  weights: {
    love: 0.08,
    loyalty: 0.06,
    respect: 0.06,
    hate: 0.08,
    fear: 0.04,
    jealousy: 0.03,
  },
} as const;
