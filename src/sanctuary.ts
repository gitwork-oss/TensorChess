import type { SessionView } from "./match/types.ts";

export function lobbyOverlayOpen(view: SessionView, sanctuaryOpen: boolean): boolean {
  return (view === "lobby" || view === "waiting") && sanctuaryOpen;
}

export function sanctuaryReturnVisible(view: SessionView, sanctuaryOpen: boolean): boolean {
  return (view === "lobby" || view === "waiting") && !sanctuaryOpen;
}

export function productHuntBadgeVisible(view: SessionView, sanctuaryOpen: boolean): boolean {
  return (view === "lobby" || view === "waiting") && !sanctuaryOpen;
}
