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
    skipChess: "Skip chess",
    twist: "Twist",
  },
  lobby: {
    title: "TensorChess",
    start: "Start match",
    simulate: "Run simulation",
    resume: "Resume",
    remove: "Delete",
    empty: "No saved matches yet",
    white: "White player",
    black: "Black player",
  },
  handoff: {
    ready: "Continue",
  },
  hud: {
    lobby: "Lobby",
    pause: "Pause simulation",
    resume: "Resume simulation",
  },
  simulation: {
    white: "Sim White",
    black: "Sim Black",
  },
} as const;
