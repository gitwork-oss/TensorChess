import { describe, expect, it } from "vitest";
import {
  CC_BY_4_LICENSE_URL,
  PLAYLIST,
  PLAYLIST_IDS,
  trackById,
  trackUrl,
} from "../playlist.ts";

describe("playlist catalog", () => {
  it("lists ten unique CC BY ancestral-rhythm tracks", () => {
    expect(PLAYLIST).toHaveLength(10);
    expect(new Set(PLAYLIST_IDS).size).toBe(10);
    expect(PLAYLIST.map((entry) => entry.title)).toEqual([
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
    ]);
    for (const entry of PLAYLIST) {
      expect(entry.artist).toBe("Kevin MacLeod");
      expect(entry.bpm).toBeGreaterThan(0);
      expect(entry.licenseUrl).toBe(CC_BY_4_LICENSE_URL);
      expect(entry.credit).toContain(entry.title);
      expect(entry.credit).toContain("Kevin MacLeod");
      expect(entry.credit).toContain("creativecommons.org/licenses/by/4.0");
      expect(entry.file.endsWith(".mp3")).toBe(true);
      expect(entry.isrc.startsWith("USUAN")).toBe(true);
    }
  });

  it("builds a host audio URL and rejects an unknown id", () => {
    const arcane = trackById("arcane");
    expect(trackUrl(arcane, "/TensorChess/")).toBe("/TensorChess/audio/arcane.mp3");
    expect(() => trackById("tendts-cosmic-swimmer")).toThrow(/unknown playlist track/);
  });
});
