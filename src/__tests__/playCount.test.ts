import { describe, expect, it, vi } from "vitest";
import { createGame } from "../../engine/src/index.ts";
import type { LocalMatch } from "../match/types.ts";
import {
  PLAY_COUNT_PENDING_KEY,
  PLAY_COUNT_STORAGE_KEY,
  PLAY_COUNT_URL,
  fetchPlayCountTotal,
  finishedPlayReport,
  forgetPendingPlay,
  paintPlayCount,
  parsePlayCountTotal,
  readPendingPlays,
  readReportedPlayIds,
  rememberPendingPlay,
  rememberReportedPlayId,
  reportFinishedPlay,
} from "../playCount.ts";

function endedMatch(overrides: Partial<LocalMatch> = {}): LocalMatch {
  return {
    id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    mode: "cpu",
    seats: { white: "Olympian", black: "Hades" },
    state: { ...createGame(), phase: "ended", winner: "white" },
    history: [],
    createdAt: 1,
    updatedAt: 2,
    humanSeat: "white",
    cpuDifficulty: "easy",
    ...overrides,
  };
}

describe("finishedPlayReport", () => {
  it("reports an ended VS CPU contest", () => {
    expect(finishedPlayReport(endedMatch(), null)).toEqual({
      contestId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      mode: "cpu",
    });
  });

  it("reports an ended oracle contest", () => {
    expect(finishedPlayReport(endedMatch({ mode: "simulation" }), null)).toEqual({
      contestId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      mode: "simulation",
    });
  });

  it("skips tutorial, unfinished, and LAN guest finishes", () => {
    expect(
      finishedPlayReport(endedMatch({ mode: "tutorial", humanSeat: "white" }), null),
    ).toBeNull();
    expect(
      finishedPlayReport(
        endedMatch({ state: createGame() }),
        null,
      ),
    ).toBeNull();
    expect(
      finishedPlayReport(endedMatch({ mode: "lan", id: "lan-ABCD" }), {
        role: "guest",
        seat: "black",
        roomCode: "ABCD",
        joinUrls: [],
        waiting: false,
        notice: null,
        playCountId: null,
      }),
    ).toBeNull();
  });

  it("lets only the LAN host report with the minted contest id", () => {
    expect(
      finishedPlayReport(endedMatch({ mode: "lan", id: "lan-ABCD" }), {
        role: "host",
        seat: "white",
        roomCode: "ABCD",
        joinUrls: [],
        waiting: false,
        notice: null,
        playCountId: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
      }),
    ).toEqual({
      contestId: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
      mode: "lan",
    });
  });
});

describe("play count storage and paint", () => {
  it("remembers reported contest ids", () => {
    const storage = new Map<string, string>();
    const api = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    };
    rememberReportedPlayId(api, "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");
    expect(readReportedPlayIds(api).has("aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee")).toBe(true);
    expect(storage.get(PLAY_COUNT_STORAGE_KEY)).toContain("aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");
  });

  it("keeps a failed report pending until the lobby retries it", () => {
    const storage = new Map<string, string>();
    const api = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    };
    const report = {
      contestId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
      mode: "cpu" as const,
    };
    rememberPendingPlay(api, report);
    expect(readPendingPlays(api)).toEqual([report]);
    expect(storage.get(PLAY_COUNT_PENDING_KEY)).toContain(report.contestId);
    rememberReportedPlayId(api, report.contestId);
    forgetPendingPlay(api, report.contestId);
    expect(readPendingPlays(api)).toEqual([]);
    expect(readReportedPlayIds(api).has(report.contestId)).toBe(true);
  });

  it("hides the footer count when the total is unknown", () => {
    const node = document.createElement("p");
    paintPlayCount(node, null, "4 contests finished");
    expect(node.hidden).toBe(true);
    expect(node.textContent).toBe("");
    paintPlayCount(node, 4, "4 contests finished");
    expect(node.hidden).toBe(false);
    expect(node.textContent).toBe("4 contests finished");
  });

  it("rejects a damaged total", () => {
    expect(() => parsePlayCountTotal({ finished: -1 })).toThrow(/non-negative integer/);
    expect(() => parsePlayCountTotal({ finished: 1.5 })).toThrow(/non-negative integer/);
  });
});

describe("play count network", () => {
  it("reads the global total", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ finished: 9 }), { status: 200 }));
    await expect(fetchPlayCountTotal(fetchImpl as unknown as typeof fetch)).resolves.toBe(9);
    expect(fetchImpl).toHaveBeenCalledWith(PLAY_COUNT_URL, { method: "GET" });
  });

  it("throws when GET fails so the lobby can hide the number", async () => {
    const fetchImpl = vi.fn(async () => new Response("nope", { status: 503 }));
    await expect(fetchPlayCountTotal(fetchImpl as unknown as typeof fetch)).rejects.toThrow(
      /GET failed: 503/,
    );
  });

  it("posts a finished contest", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ finished: 10 }), { status: 200 }));
    await expect(
      reportFinishedPlay(
        { contestId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", mode: "cpu" },
        fetchImpl as unknown as typeof fetch,
      ),
    ).resolves.toBe(10);
  });
});
