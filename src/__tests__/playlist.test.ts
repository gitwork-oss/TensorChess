import { describe, expect, it } from "vitest";
import {
  CC_BY_4_LICENSE_URL,
  COSMIC_SWIMMER_BPM,
  PLAYLIST,
  PLAYLIST_IDS,
  trackById,
  trackUrl,
} from "../playlist.ts";

const ORIGINAL_TITLES = [
  "Arcane",
  "Rite of Passage",
  "Lotus",
  "Tafi Maradi no voice",
  "Thunderhead",
  "Firesong",
  "Journey To Ascend",
  "Tikopia",
  "Kumasi Groove",
  "Dentaneosuchus Hunt",
];

const COSMIC_TEMPO_TITLES = [
  "Level Up",
  "Night in Venice",
  "Expeditionary",
  "Devastation and Revenge",
  "Street Party",
  "New Friendly",
  "Adventure Meme",
  "Umbrella Pants",
  "Sitario",
  "Cyberia",
];

const ENCORE_TITLES = [
  "Light Sting",
  "Spy Groove",
  "Misuse",
  "Go Cart",
  "Dubakupado",
  "Funky Chunk",
  "Celebration",
  "On Hold for You",
  "Disco Medusae",
  "No Frills Comparsa",
  "Kool Kats",
  "Protofunk",
  "Ancient Mystery Waltz (Allegro)",
  "Bump in the Night",
  "Morgana Rides",
  "Rocket",
  "Artifact",
  "Bass Vibes",
  "Rock Hybrid",
  "Darkening Developments",
];

const LIBRARY_TITLES = [
  "Babylon",
  "East of Tunesia",
  "Ibn Al-Noor",
  "Zanzibar",
  "Black Bird",
  "Legend of One",
  "Halls of the Undead",
  "Jalandhar",
  "Arid Foothills",
  "Heavy Heart",
  "Disco con Tutti",
  "Chill",
  "Double Drift",
  "Hard Boiled",
  "Spy Glass",
  "Twisting",
  "Invariance",
  "Blue Scorpion",
  "Rising Game",
  "Final Battle of the Dark Wizards",
  "Southern Gothic",
  "Deadly Roulette",
  "Andreas Theme",
  "One Sly Move",
  "Lobby Time",
  "Mesmerizing Galaxy",
  "Perigrine Grandeur",
  "Firmament",
  "Griphop",
  "Return of the Mummy",
];

describe("playlist catalog", () => {
  it("lists seventy unique CC BY tracks, including ten at Cosmic Swimmer tempo", () => {
    expect(PLAYLIST).toHaveLength(70);
    expect(new Set(PLAYLIST_IDS).size).toBe(70);
    expect(PLAYLIST.map((entry) => entry.title)).toEqual([
      ...ORIGINAL_TITLES,
      ...COSMIC_TEMPO_TITLES,
      ...ENCORE_TITLES,
      ...LIBRARY_TITLES,
    ]);
    const cosmicTempo = PLAYLIST.filter((entry) => COSMIC_TEMPO_TITLES.includes(entry.title));
    expect(cosmicTempo).toHaveLength(10);
    for (const entry of cosmicTempo) {
      expect(entry.bpm).toBe(COSMIC_SWIMMER_BPM);
    }
    for (const entry of PLAYLIST) {
      expect(entry.bpm).toBeGreaterThan(0);
      expect(entry.licenseUrl).toBe(CC_BY_4_LICENSE_URL);
      expect(entry.credit).toContain(entry.title);
      expect(entry.credit).toContain(entry.artist);
      expect(entry.credit).toContain("creativecommons.org/licenses/by/4.0");
      expect(entry.file.endsWith(".mp3")).toBe(true);
      if (entry.artist === "Kevin MacLeod") {
        expect(entry.isrc.startsWith("USUAN")).toBe(true);
        expect(entry.sourceUrl).toBe("https://incompetech.com/music/royalty-free/");
      } else {
        expect(entry.sourceUrl.startsWith("https://freemusicarchive.org/")).toBe(true);
      }
    }
  });

  it("builds a host audio URL and rejects an unknown id", () => {
    const arcane = trackById("arcane");
    expect(trackUrl(arcane, "/TensorChess/")).toBe("/TensorChess/audio/arcane.mp3");
    expect(() => trackById("tendts-cosmic-swimmer")).toThrow(/unknown playlist track/);
  });
});