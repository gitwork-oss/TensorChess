export const COPY = {
  title: "TensorChess",
  hint: "Drag to rotate · Scroll to zoom · Click a piece, then a legal cell",
  phase: {
    chess: "Contest of Ares: move or capture",
    buy: "Temple tribute: buy this cell or skip",
    twist: "Atlas turn: rotate a vertex or skip",
    ended: "The Fates have spoken",
  },
  layers: {
    instinct: "Ares",
    emotion: "Aphrodite",
    logic: "Athena",
    spirit: "Zeus",
  },
  players: {
    white: "Olympian",
    black: "Hades",
  },
  actions: {
    buy: "Consecrate cell",
    skipBuy: "Skip tribute",
    skipTwist: "Hold the world",
    skipChess: "Skip contest",
    twist: "Turn",
  },
  lobby: {
    title: "TensorChess",
    start: "Enter the contest",
    simulate: "Consult the oracle",
    resume: "Resume",
    remove: "Delete",
    empty: "No contests saved yet",
    white: "Olympian champion",
    black: "Underworld champion",
    oracleTitle: "Which god should the oracle enthrone?",
    oracleCancel: "Return to the contest",
  },
  handoff: {
    ready: "Approach the altar",
  },
  hud: {
    lobby: "Return to lobby",
    pause: "Pause oracle",
    resume: "Resume oracle",
  },
  simulation: {
    white: "Oracle",
    black: "Shade",
    seeking: "Oracle seeking",
    recast: "The favored god did not prevail. The oracle casts again.",
    fail: "The oracle could not enthrone",
  },
} as const;
