export type LanSetupIntent = "idle" | "host" | "join";

export function defaultLanChampionName(
  intent: Exclude<LanSetupIntent, "idle">,
  seats: { white: string; black: string },
): string {
  return intent === "host" ? seats.white : seats.black;
}

export function resolveLanChampionName(
  typed: string,
  intent: Exclude<LanSetupIntent, "idle">,
  seats: { white: string; black: string },
): string {
  const trimmed = typed.trim();
  return trimmed.length > 0 ? trimmed : defaultLanChampionName(intent, seats);
}
