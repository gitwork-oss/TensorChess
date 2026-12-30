import { apply, createGame, type Command, type GameState } from "../../engine/src/index.ts";
import type { CellId } from "../../engine/src/types.ts";
import { parseCommand } from "../../net/src/index.ts";
import type { LocalMatch, MatchMode } from "./types.ts";

export type TranscriptReader = (
  key: string,
  values?: Record<string, string | number>,
) => string;

export type MatchTranscriptBundle = {
  version: string;
  exportedAt: string;
  seats: { white: string; black: string };
  mode: MatchMode;
  winner: GameState["winner"];
  scores: { white: number; black: number };
  phase: GameState["phase"];
  history: Command[];
  text: string;
};

export type MatchTranscriptResult = {
  text: string;
  json: MatchTranscriptBundle;
};

const FACE_GODS = ["Ares", "Aphrodite", "Athena", "Zeus"] as const;

export function canExportMatchTranscript(mode: MatchMode): boolean {
  return mode === "cpu" || mode === "simulation";
}

function formatCellLabel(cell: CellId, read: TranscriptReader): string {
  const god = FACE_GODS[cell.face as 0 | 1 | 2 | 3] ?? read("copy.transcript.unknownFace", { face: cell.face });
  return read("copy.transcript.cell", { god, index: cell.index });
}

export function formatCommandLabel(command: Command, read: TranscriptReader): string {
  if (command.type === "MovePiece") {
    return read("copy.transcript.move", {
      from: formatCellLabel(command.from, read),
      to: formatCellLabel(command.to, read),
    });
  }
  if (command.type === "BuyCell") {
    return read("copy.transcript.buy", { cell: formatCellLabel(command.cell, read) });
  }
  if (command.type === "SkipBuy") {
    return read("copy.transcript.skipBuy");
  }
  if (command.type === "SkipTwist") {
    return read("copy.transcript.skipTwist");
  }
  if (command.type === "SkipChess") {
    return read("copy.transcript.skipChess");
  }
  const sign = command.direction === 1 ? "+" : "-";
  return read("copy.transcript.twist", { vertex: command.vertex, sign });
}

function phaseLabel(phase: GameState["phase"], read: TranscriptReader): string {
  if (phase === "chess" || phase === "buy" || phase === "twist" || phase === "ended") {
    return read(`copy.transcript.phase.${phase}`);
  }
  throw new Error(`unknown transcript phase: ${phase}`);
}

function replayHistory(history: Command[]): Command[] {
  return history.map((entry, index) => {
    try {
      return parseCommand(entry);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "invalid command";
      throw new Error(`history[${index}]: ${detail}`);
    }
  });
}

export function buildTranscriptText(
  match: Pick<LocalMatch, "seats" | "state" | "history">,
  read: TranscriptReader,
): string {
  const history = replayHistory(match.history);
  const lines: string[] = [];
  lines.push(
    read("copy.transcript.header", {
      white: match.seats.white,
      black: match.seats.black,
      phase: phaseLabel(match.state.phase, read),
      turn: match.state.turn,
    }),
  );
  let cursor = createGame();
  for (const command of history) {
    const turn = cursor.turn;
    const ply = cursor.ply;
    const seatName = match.seats[cursor.current];
    const phaseBefore = cursor.phase;
    const action = formatCommandLabel(command, read);
    cursor = apply(cursor, command);
    lines.push(
      read("copy.transcript.line", {
        turn,
        ply,
        seat: seatName,
        phase: phaseLabel(phaseBefore, read),
        action,
        favorWhite: cursor.scores.white.toFixed(1),
        favorBlack: cursor.scores.black.toFixed(1),
      }),
    );
  }
  if (match.state.phase === "ended") {
    if (match.state.winner === "draw") {
      lines.push(read("copy.transcript.footerDraw"));
    } else if (match.state.winner === "white" || match.state.winner === "black") {
      lines.push(
        read("copy.transcript.footerWinner", {
          name: match.seats[match.state.winner],
          white: match.state.scores.white.toFixed(1),
          black: match.state.scores.black.toFixed(1),
        }),
      );
    } else {
      throw new Error("ended contest is missing a winner");
    }
  } else {
    lines.push(
      read("copy.transcript.footerOngoing", {
        white: match.state.scores.white.toFixed(1),
        black: match.state.scores.black.toFixed(1),
      }),
    );
  }
  return lines.join("\n");
}

export function exportMatchTranscript(
  match: LocalMatch,
  appVersion: string,
  read: TranscriptReader,
): MatchTranscriptResult {
  if (!canExportMatchTranscript(match.mode)) {
    throw new Error("transcript export is not available for this contest");
  }
  if (appVersion.trim() === "") {
    throw new Error("transcript export needs an app version");
  }
  const history = replayHistory(match.history);
  const text = buildTranscriptText({ ...match, history }, read);
  const json: MatchTranscriptBundle = {
    version: appVersion,
    exportedAt: new Date().toISOString(),
    seats: { white: match.seats.white, black: match.seats.black },
    mode: match.mode,
    winner: match.state.winner,
    scores: { white: match.state.scores.white, black: match.state.scores.black },
    phase: match.state.phase,
    history: structuredClone(history),
    text,
  };
  return { text, json };
}

export function transcriptJsonString(bundle: MatchTranscriptBundle): string {
  return JSON.stringify(bundle, null, 2);
}
