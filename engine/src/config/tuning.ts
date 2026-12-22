export const FACE_DIVISIONS = 8;
export const FACE_COUNT = 4;
export const VERTEX_COUNT = 4;
export const CELLS_PER_FACE = FACE_DIVISIONS * FACE_DIVISIONS;
export const CELL_COUNT = FACE_COUNT * CELLS_PER_FACE;

export const LAYERS = ["instinct", "emotion", "logic", "spirit"] as const;

export const TUNING = {
  startingCash: 240,
  buyPrice: 18,
  rentBase: 8,
  paydayPerCell: 3,
  turnLimit: 24,
  love0: 80,
  loveDecay: 0.04,
  hate0: 8,
  loyaltyInertia: 0.35,
  twistAngle: (2 * Math.PI) / 3,
  score: {
    presence: 1.4,
    love: 0.04,
    loyalty: 0.03,
    respect: 0.03,
    hate: 0.03,
    fear: 0.02,
    captureConflict: 1.6,
    rentConflict: 0.8,
    bankruptConflict: 3.2,
    jealousyConflict: 0.04,
  },
} as const;
