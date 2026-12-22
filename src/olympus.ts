import {
  apply,
  createGame,
  pieceAt,
  type Command,
  type GameState,
  type PlayerId,
} from "../engine/src/index.ts";
import type { HouseId } from "../rank/src/index.ts";

export const FACE_GODS = [
  {
    face: 0,
    layer: "instinct",
    god: "Ares",
    domain: "War and impulse",
    accent: "#c2413a",
  },
  {
    face: 1,
    layer: "emotion",
    god: "Aphrodite",
    domain: "Desire and bond",
    accent: "#d4788a",
  },
  {
    face: 2,
    layer: "logic",
    god: "Athena",
    domain: "Strategy and craft",
    accent: "#c9a227",
  },
  {
    face: 3,
    layer: "spirit",
    god: "Zeus",
    domain: "Sky and decree",
    accent: "#7aa2d6",
  },
] as const;

export type FaceGod = (typeof FACE_GODS)[number];

export function faceGod(face: number): FaceGod {
  const god = FACE_GODS[face];
  if (!god) {
    throw new Error(`unknown tetrahedron face: ${face}`);
  }
  return god;
}

export function divineOrder(house: HouseId): string {
  if (house === "clyma") return "Mortal";
  if (house === "krona") return "Hero";
  if (house === "exyna") return "Demigod";
  if (house === "cynta") return "Olympian";
  throw new Error(`unknown divine house: ${house}`);
}

export function templeCounts(
  ownership: GameState["ownership"],
  player: PlayerId,
): [number, number, number, number] {
  const counts: [number, number, number, number] = [0, 0, 0, 0];
  for (const [key, owner] of Object.entries(ownership)) {
    if (owner !== player) continue;
    const face = Number(key.split(":")[0]);
    if (face === 0 || face === 1 || face === 2 || face === 3) {
      counts[face] += 1;
    }
  }
  return counts;
}

export function favorShare(white: number, black: number): { white: number; black: number } {
  const left = Math.max(0, white);
  const right = Math.max(0, black);
  const total = left + right;
  if (total <= 0) {
    return { white: 50, black: 50 };
  }
  return {
    white: (left / total) * 100,
    black: (right / total) * 100,
  };
}

function ownedCount(state: GameState, player: PlayerId): number {
  return Object.values(state.ownership).filter((owner) => owner === player).length;
}

export function omenBetween(
  prev: GameState | null,
  next: GameState,
  seats: Record<PlayerId, string>,
): string | null {
  if (!prev) {
    return `${seats[next.current]} steps onto the marble. The gods are watching.`;
  }
  if (next.phase === "ended" && prev.phase !== "ended") {
    if (next.winner === "draw") {
      return "The Fates call a draw. Neither throne is claimed.";
    }
    if (next.winner === "white" || next.winner === "black") {
      return `${seats[next.winner]} takes the laurels. Olympus remembers.`;
    }
  }
  for (const player of ["white", "black"] as const) {
    if (next.players[player].captures > prev.players[player].captures) {
      return `${seats[player]} claims a fallen champion. Ares nods.`;
    }
  }
  for (const player of ["white", "black"] as const) {
    if (ownedCount(next, player) > ownedCount(prev, player)) {
      return `${seats[player]} raises a temple. Tribute will follow.`;
    }
  }
  if (next.phase === "buy" && prev.phase !== "buy") {
    return "The temple doors open. Buy the cell, or leave the offering.";
  }
  if (next.phase === "twist" && prev.phase !== "twist") {
    return "Atlas waits. Turn a vertex, or let the world stand.";
  }
  if (next.current !== prev.current && next.phase === "chess") {
    return `${seats[next.current]} inherits the contest.`;
  }
  return null;
}

export const GOD_IMPACT_WEIGHTS = {
  presence: 1.4,
  temple: 0.35,
  capture: 1.6,
  buy: 0.5,
} as const;

export type GodImpactRow = {
  face: number;
  god: FaceGod["god"];
  impact: number;
  presence: number;
  temples: number;
  captures: number;
  buys: number;
  winnerPresence: number;
};

export type GodImpactResult = {
  winner: FaceGod;
  rows: GodImpactRow[];
};

function emptyFaceCounts(): [number, number, number, number] {
  return [0, 0, 0, 0];
}

function assertFace(face: number): 0 | 1 | 2 | 3 {
  if (face === 0 || face === 1 || face === 2 || face === 3) {
    return face;
  }
  throw new Error(`unknown tetrahedron face: ${face}`);
}

function replayFaceEvents(history: Command[]): {
  captures: [number, number, number, number];
  buys: [number, number, number, number];
} {
  const captures = emptyFaceCounts();
  const buys = emptyFaceCounts();
  let replay = createGame();

  for (const command of history) {
    if (command.type === "MovePiece") {
      const captured = pieceAt(replay, command.to);
      if (captured && captured.owner !== replay.current) {
        captures[assertFace(command.to.face)] += 1;
      }
    }
    if (command.type === "BuyCell") {
      buys[assertFace(command.cell.face)] += 1;
    }
    replay = apply(replay, command);
  }

  return { captures, buys };
}

function compareGodRows(left: GodImpactRow, right: GodImpactRow): number {
  if (left.impact !== right.impact) {
    return right.impact - left.impact;
  }
  if (left.winnerPresence !== right.winnerPresence) {
    return right.winnerPresence - left.winnerPresence;
  }
  return right.face - left.face;
}

export function godImpact(state: GameState, history: Command[]): GodImpactResult {
  const { captures, buys } = replayFaceEvents(history);
  const rows: GodImpactRow[] = FACE_GODS.map((god) => {
    const presence = state.pieces.filter((piece) => piece.cell.face === god.face).length;
    const temples =
      templeCounts(state.ownership, "white")[god.face] +
      templeCounts(state.ownership, "black")[god.face];
    const winnerPresence =
      state.winner === "white" || state.winner === "black"
        ? state.pieces.filter(
            (piece) => piece.owner === state.winner && piece.cell.face === god.face,
          ).length
        : 0;
    const impact =
      presence * GOD_IMPACT_WEIGHTS.presence +
      temples * GOD_IMPACT_WEIGHTS.temple +
      captures[god.face] * GOD_IMPACT_WEIGHTS.capture +
      buys[god.face] * GOD_IMPACT_WEIGHTS.buy;
    return {
      face: god.face,
      god: god.god,
      impact,
      presence,
      temples,
      captures: captures[god.face],
      buys: buys[god.face],
      winnerPresence,
    };
  });

  const ranked = [...rows].sort(compareGodRows);
  const best = ranked[0];
  if (!best) {
    throw new Error("god impact produced no rows");
  }
  return { winner: faceGod(best.face), rows };
}

export function godImpactBanner(result: GodImpactResult): string {
  const row = result.rows.find((entry) => entry.face === result.winner.face);
  if (!row) {
    throw new Error(`missing impact row for ${result.winner.god}`);
  }
  return `${result.winner.god} had the greatest impact (${row.impact.toFixed(1)}).`;
}
