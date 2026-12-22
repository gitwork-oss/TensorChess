import { describe, expect, it } from "vitest";
import {
  apply,
  createGame,
  legalCommands,
  pieceAt,
  type Command,
  type GameState,
} from "../../engine/src/index.ts";
import {
  divineOrder,
  faceGod,
  favorShare,
  godImpact,
  godImpactBanner,
  omenBetween,
  templeCounts,
} from "../olympus.ts";

const seats = { white: "Olympian", black: "Hades" };

describe("face gods", () => {
  it("maps the four LIFE faces onto Olympians", () => {
    expect(faceGod(0).god).toBe("Ares");
    expect(faceGod(1).god).toBe("Aphrodite");
    expect(faceGod(2).god).toBe("Athena");
    expect(faceGod(3).god).toBe("Zeus");
  });

  it("rejects an unknown face", () => {
    expect(() => faceGod(4)).toThrow(/unknown tetrahedron face/);
  });
});

describe("divine order", () => {
  it("climbs from Mortal to Olympian", () => {
    expect(divineOrder("clyma")).toBe("Mortal");
    expect(divineOrder("krona")).toBe("Hero");
    expect(divineOrder("exyna")).toBe("Demigod");
    expect(divineOrder("cynta")).toBe("Olympian");
  });
});

describe("temples and favor", () => {
  it("counts owned cells per face", () => {
    expect(
      templeCounts(
        {
          "0:1": "white",
          "0:2": "white",
          "2:4": "black",
          "3:8": "white",
        },
        "white",
      ),
    ).toEqual([2, 0, 0, 1]);
  });

  it("splits favor from the two LIFE scores", () => {
    expect(favorShare(75, 25)).toEqual({ white: 75, black: 25 });
    expect(favorShare(0, 0)).toEqual({ white: 50, black: 50 });
  });
});

describe("omens", () => {
  it("announces the opening contest", () => {
    const game = createGame();
    expect(omenBetween(null, game, seats)).toMatch(/marble/);
  });

  it("announces a capture", () => {
    const prev = createGame();
    const next = {
      ...prev,
      players: {
        ...prev.players,
        white: { ...prev.players.white, captures: 1 },
      },
    };
    expect(omenBetween(prev, next, seats)).toMatch(/Ares/);
  });
});

function play(state: GameState, history: Command[], command: Command): GameState {
  history.push(command);
  return apply(state, command);
}

function settleTurn(state: GameState, history: Command[]): GameState {
  let next = state;
  if (next.phase === "buy") {
    next = play(next, history, { type: "SkipBuy" });
  }
  if (next.phase === "twist") {
    next = play(next, history, { type: "SkipTwist" });
  }
  return next;
}

function firstMove(state: GameState): Command {
  const move = legalCommands(state).find((command) => command.type === "MovePiece");
  if (!move) {
    throw new Error("expected a legal chess move");
  }
  return move;
}

describe("god impact", () => {
  it("ignores player-wide affect and scores only face-local effort", () => {
    const game = createGame();
    const result = godImpact({ ...game, winner: "draw", phase: "ended" }, []);
    const zeus = result.rows.find((row) => row.god === "Zeus");
    const ares = result.rows.find((row) => row.god === "Ares");
    expect(zeus?.impact).toBe(0);
    expect(ares?.presence).toBe(16);
    expect(ares?.impact).toBe(16 * 1.4);
  });

  it("ranks the face with more standing pieces and temples", () => {
    const game = createGame();
    const pieces = game.pieces.map((piece, index) => ({
      ...piece,
      cell: { face: 2, index },
    }));
    const ownership = { ...game.ownership, "2:40": "white" as const, "2:41": "black" as const };
    const result = godImpact(
      { ...game, pieces, ownership, winner: "white", phase: "ended" },
      [],
    );
    expect(result.winner.god).toBe("Athena");
    expect(result.rows.find((row) => row.god === "Athena")?.temples).toBe(2);
  });

  it("breaks an impact tie with the contest winner's presence", () => {
    const game = createGame();
    const result = godImpact({ ...game, winner: "white", phase: "ended" }, []);
    expect(result.rows.find((row) => row.god === "Ares")?.impact).toBe(
      result.rows.find((row) => row.god === "Aphrodite")?.impact,
    );
    expect(result.winner.god).toBe("Ares");
  });

  it("breaks a remaining tie with Zeus, then Athena, Aphrodite, Ares", () => {
    const game = createGame();
    const result = godImpact({ ...game, winner: "draw", phase: "ended" }, []);
    expect(result.winner.god).toBe("Aphrodite");
  });

  it("attributes a capture to the face where it landed", () => {
    let state = createGame();
    const history: Command[] = [];
    let captureFace: number | null = null;

    for (let step = 0; step < 240 && captureFace === null; step += 1) {
      if (state.phase === "ended") {
        break;
      }
      if (state.phase === "chess") {
        const commands = legalCommands(state);
        const capture = commands.find((command) => {
          if (command.type !== "MovePiece") {
            return false;
          }
          const occupant = pieceAt(state, command.to);
          return Boolean(occupant && occupant.owner !== state.current);
        });
        const command = capture ?? firstMove(state);
        if (command.type === "MovePiece") {
          const occupant = pieceAt(state, command.to);
          if (occupant && occupant.owner !== state.current) {
            captureFace = command.to.face;
          }
        }
        state = play(state, history, command);
        continue;
      }
      state = settleTurn(state, history);
    }

    expect(captureFace).not.toBeNull();
    if (captureFace === null) {
      return;
    }
    const result = godImpact({ ...state, phase: "ended", winner: state.winner ?? "draw" }, history);
    expect(result.rows[captureFace]?.captures).toBeGreaterThan(0);
    expect(result.rows.reduce((sum, row) => sum + row.captures, 0)).toBe(1);
  });

  it("attributes a bought cell to that cell's face", () => {
    let state = createGame();
    const history: Command[] = [];
    state = play(state, history, firstMove(state));
    expect(state.phase).toBe("buy");
    const buy = legalCommands(state).find((command) => command.type === "BuyCell");
    expect(buy?.type).toBe("BuyCell");
    if (!buy || buy.type !== "BuyCell") {
      return;
    }
    state = play(state, history, buy);
    const result = godImpact({ ...state, phase: "ended", winner: "white" }, history);
    expect(result.rows[buy.cell.face]?.buys).toBe(1);
    expect(result.rows.reduce((sum, row) => sum + row.buys, 0)).toBe(1);
  });

  it("names the winning god and impact on the banner", () => {
    const game = createGame();
    const result = godImpact({ ...game, winner: "white", phase: "ended" }, []);
    expect(godImpactBanner(result)).toBe("Ares had the greatest impact (22.4).");
  });
});
