import { describe, expect, it } from "vitest";
import { COPY, apply, createGame, legalMovesFor } from "../../../engine/src/index.ts";
import { parseCommand } from "../../../net/src/index.ts";
import { setActiveLocale, t } from "../../i18n/index.ts";
import {
  buildTranscriptText,
  canExportMatchTranscript,
  exportMatchTranscript,
  formatCommandLabel,
  transcriptJsonString,
} from "../transcript.ts";
import type { LocalMatch } from "../types.ts";
import type { Command } from "../../../engine/src/index.ts";

function read(key: string, values?: Record<string, string | number>): string {
  return t(key, values);
}

function playWhiteOpening(): { history: Command[]; state: ReturnType<typeof createGame> } {
  let state = createGame();
  const history: Command[] = [];
  const pawn = state.pieces.find((piece) => piece.owner === "white" && piece.kind === "pawn");
  if (!pawn) {
    throw new Error("missing pawn");
  }
  const moves = legalMovesFor(state, pawn);
  if (moves.length === 0) {
    throw new Error("missing pawn move");
  }
  const move: Command = { type: "MovePiece", from: pawn.cell, to: moves[0] };
  history.push(move);
  state = apply(state, move);
  if (state.phase === "buy") {
    const skipBuy: Command = { type: "SkipBuy" };
    history.push(skipBuy);
    state = apply(state, skipBuy);
  }
  const skipTwist: Command = { type: "SkipTwist" };
  history.push(skipTwist);
  state = apply(state, skipTwist);
  return { history, state };
}

function sampleMatch(overrides: Partial<LocalMatch> = {}): LocalMatch {
  const opening = playWhiteOpening();
  return {
    id: "match-1",
    mode: "cpu",
    seats: { white: COPY.players.white, black: COPY.players.black },
    state: opening.state,
    history: opening.history,
    createdAt: 1,
    updatedAt: 2,
    ...overrides,
  };
}

describe("match transcript", () => {
  it("replays a short opening into one line per command", () => {
    setActiveLocale("en");
    const match = sampleMatch();
    const text = buildTranscriptText(match, read);
    const lines = text.split("\n");
    expect(lines).toHaveLength(match.history.length + 2);
    expect(lines[0]).toContain(COPY.players.white);
    expect(lines[0]).toContain(COPY.players.black);
    expect(text).toContain("Move ");
    expect(text).toContain("Contest still open.");
    expect(canExportMatchTranscript("cpu")).toBe(true);
    expect(canExportMatchTranscript("simulation")).toBe(true);
    expect(canExportMatchTranscript("lan")).toBe(false);
    expect(canExportMatchTranscript("tutorial")).toBe(false);
  });

  it("names the laurels when the contest has ended", () => {
    setActiveLocale("en");
    const opening = playWhiteOpening();
    const match = sampleMatch({
      state: {
        ...opening.state,
        phase: "ended",
        winner: "white",
        scores: { white: 4.2, black: 1.1 },
      },
    });
    const text = buildTranscriptText(match, read);
    expect(text).toContain("Olympian takes the laurels");
    expect(text).toContain("4.2");
    expect(text).toContain("1.1");
  });

  it("exports JSON that round-trips through parseCommand", () => {
    setActiveLocale("en");
    const match = sampleMatch({ mode: "simulation" });
    const exported = exportMatchTranscript(match, "0.41.recall", read);
    expect(exported.json.version).toBe("0.41.recall");
    expect(exported.json.mode).toBe("simulation");
    expect(exported.json.seats).toEqual(match.seats);
    expect(exported.json.history).toHaveLength(match.history.length);
    expect(exported.json.text).toBe(exported.text);
    expect(exported.json.scores).toEqual(match.state.scores);
    expect(exported.json.phase).toBe(match.state.phase);
    expect(typeof exported.json.exportedAt).toBe("string");
    const parsed = JSON.parse(transcriptJsonString(exported.json)) as {
      history: unknown[];
      version: string;
    };
    expect(parsed.version).toBe("0.41.recall");
    expect(parsed.history.map((entry) => parseCommand(entry))).toEqual(match.history);
  });

  it("labels every command type", () => {
    setActiveLocale("en");
    expect(formatCommandLabel({ type: "SkipBuy" }, read)).toBe(COPY.transcript.skipBuy);
    expect(formatCommandLabel({ type: "SkipTwist" }, read)).toBe(COPY.transcript.skipTwist);
    expect(formatCommandLabel({ type: "SkipChess" }, read)).toBe(COPY.transcript.skipChess);
    expect(
      formatCommandLabel({ type: "BuyCell", cell: { face: 0, index: 2 } }, read),
    ).toContain("Ares");
    expect(
      formatCommandLabel({ type: "TwistVertex", vertex: 1, direction: -1 }, read),
    ).toContain("1");
  });

  it("rejects tutorial, LAN, empty version, and damaged history", () => {
    setActiveLocale("en");
    const match = sampleMatch();
    expect(() => exportMatchTranscript({ ...match, mode: "tutorial" }, "0.41.recall", read)).toThrow(
      /not available/,
    );
    expect(() => exportMatchTranscript({ ...match, mode: "lan" }, "0.41.recall", read)).toThrow(
      /not available/,
    );
    expect(() => exportMatchTranscript(match, "  ", read)).toThrow(/app version/);
    expect(() =>
      buildTranscriptText(
        { ...match, history: [{ type: "Warp" } as unknown as Command] },
        read,
      ),
    ).toThrow(/history\[0\]/);
  });

  it("records a draw footer", () => {
    setActiveLocale("en");
    const opening = playWhiteOpening();
    const text = buildTranscriptText(
      sampleMatch({
        state: { ...opening.state, phase: "ended", winner: "draw" },
      }),
      read,
    );
    expect(text).toContain(COPY.transcript.footerDraw);
  });
});
