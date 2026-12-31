import type { LocalMatch, LanPresence, MatchMode } from "./match/types.ts";

export const PLAY_COUNT_URL = "https://gitwork.dev/api/tensorchess/plays";
export const PLAY_COUNT_STORAGE_KEY = "tensorchess.reportedPlays";
export const PLAY_COUNT_PENDING_KEY = "tensorchess.pendingPlays";

export type PlayCountMode = "cpu" | "simulation" | "lan";

export type PlayCountReport = {
  contestId: string;
  mode: PlayCountMode;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isPlayCountMode(mode: MatchMode): mode is PlayCountMode {
  return mode === "cpu" || mode === "simulation" || mode === "lan";
}

export function finishedPlayReport(
  match: LocalMatch | null,
  lan: LanPresence | null,
): PlayCountReport | null {
  if (!match || match.state.phase !== "ended") {
    return null;
  }
  if (!isPlayCountMode(match.mode)) {
    return null;
  }
  if (match.mode === "lan") {
    if (lan?.role !== "host" || !lan.playCountId) {
      return null;
    }
    return { contestId: lan.playCountId, mode: "lan" };
  }
  if (!UUID.test(match.id)) {
    throw new Error("finished contest is missing a play count id");
  }
  return { contestId: match.id.toLowerCase(), mode: match.mode };
}

export function parsePlayCountTotal(value: unknown): number {
  if (!value || typeof value !== "object") {
    throw new Error("play count response must be an object");
  }
  const finished = (value as { finished?: unknown }).finished;
  if (typeof finished !== "number" || !Number.isInteger(finished) || finished < 0) {
    throw new Error("play count finished must be a non-negative integer");
  }
  return finished;
}

export function readReportedPlayIds(storage: Pick<Storage, "getItem">): Set<string> {
  const raw = storage.getItem(PLAY_COUNT_STORAGE_KEY);
  if (raw === null || raw === "") {
    return new Set();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("reported play ids are damaged");
  }
  if (!Array.isArray(parsed) || parsed.some((entry) => typeof entry !== "string")) {
    throw new Error("reported play ids must be a string array");
  }
  return new Set(parsed);
}

export function rememberReportedPlayId(
  storage: Pick<Storage, "getItem" | "setItem">,
  contestId: string,
): void {
  const ids = readReportedPlayIds(storage);
  ids.add(contestId);
  storage.setItem(PLAY_COUNT_STORAGE_KEY, JSON.stringify([...ids]));
}

function parsePendingPlay(value: unknown): PlayCountReport {
  if (!value || typeof value !== "object") {
    throw new Error("pending play must be an object");
  }
  const contestId = (value as { contestId?: unknown }).contestId;
  const mode = (value as { mode?: unknown }).mode;
  if (typeof contestId !== "string" || !UUID.test(contestId)) {
    throw new Error("pending play is missing a contest id");
  }
  if (mode !== "cpu" && mode !== "simulation" && mode !== "lan") {
    throw new Error("pending play has an unknown mode");
  }
  return { contestId: contestId.toLowerCase(), mode };
}

export function readPendingPlays(storage: Pick<Storage, "getItem">): PlayCountReport[] {
  const raw = storage.getItem(PLAY_COUNT_PENDING_KEY);
  if (raw === null || raw === "") {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("pending plays are damaged");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("pending plays must be an array");
  }
  return parsed.map(parsePendingPlay);
}

export function rememberPendingPlay(
  storage: Pick<Storage, "getItem" | "setItem">,
  report: PlayCountReport,
): void {
  const pending = readPendingPlays(storage).filter((entry) => entry.contestId !== report.contestId);
  pending.push({ contestId: report.contestId.toLowerCase(), mode: report.mode });
  storage.setItem(PLAY_COUNT_PENDING_KEY, JSON.stringify(pending));
}

export function forgetPendingPlay(
  storage: Pick<Storage, "getItem" | "setItem">,
  contestId: string,
): void {
  const pending = readPendingPlays(storage).filter((entry) => entry.contestId !== contestId);
  storage.setItem(PLAY_COUNT_PENDING_KEY, JSON.stringify(pending));
}

export async function fetchPlayCountTotal(
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  const response = await fetchImpl(PLAY_COUNT_URL, { method: "GET" });
  if (!response.ok) {
    throw new Error(`play count GET failed: ${response.status}`);
  }
  return parsePlayCountTotal(await response.json());
}

export async function reportFinishedPlay(
  report: PlayCountReport,
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  const response = await fetchImpl(PLAY_COUNT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(report),
  });
  if (!response.ok) {
    throw new Error(`play count POST failed: ${response.status}`);
  }
  return parsePlayCountTotal(await response.json());
}

export function paintPlayCount(
  node: HTMLElement,
  total: number | null,
  label: string,
): void {
  if (total === null) {
    node.hidden = true;
    node.textContent = "";
    return;
  }
  node.hidden = false;
  node.textContent = label;
}
