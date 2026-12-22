export const COPY = {
  title: "TensorChess",
  hint: "Drag to rotate · Scroll to zoom · Click a piece, then a legal cell",
  phase: {
    chess: "Chess: move or capture",
    buy: "Monopoly: buy this cell or skip",
    twist: "Twist: rotate a vertex or skip",
    ended: "Game over",
  },
  layers: {
    instinct: "Instinct",
    emotion: "Emotion",
    logic: "Logic",
    spirit: "Spirit",
  },
  players: {
    white: "White",
    black: "Black",
  },
  actions: {
    buy: "Buy cell",
    skipBuy: "Skip buy",
    skipTwist: "Skip twist",
    twist: "Twist",
  },
} as const;
