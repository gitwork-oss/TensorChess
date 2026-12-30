import { describe, expect, it } from "vitest";
import { catalogFor, setActiveLocale, t } from "../i18n/index.ts";
import {
  downloadTranscriptJson,
  isTranscriptOpen,
  paintTranscriptOverlay,
  setTranscriptOpen,
  transcriptOverlayCopyFrom,
  type TranscriptOverlayNodes,
} from "../transcriptOverlay.ts";

function nodes(): TranscriptOverlayNodes {
  return {
    root: document.createElement("section"),
    card: document.createElement("div"),
    closer: document.createElement("button"),
    kicker: document.createElement("p"),
    title: document.createElement("h2"),
    body: document.createElement("pre"),
    copyText: document.createElement("button"),
    copyJson: document.createElement("button"),
    download: document.createElement("button"),
  };
}

describe("transcript overlay", () => {
  it("opens and closes the dialog", () => {
    const root = document.createElement("section");
    root.hidden = true;
    expect(isTranscriptOpen(root)).toBe(false);
    setTranscriptOpen(root, true);
    expect(isTranscriptOpen(root)).toBe(true);
    setTranscriptOpen(root, false);
    expect(root.hidden).toBe(true);
  });

  it("paints English transcript chrome and body text", () => {
    setActiveLocale("en");
    const ui = nodes();
    paintTranscriptOverlay(ui, transcriptOverlayCopyFrom((key) => t(key)), "T1.0 · Olympian");
    expect(ui.title.textContent).toBe(catalogFor("en").copy.transcript.title);
    expect(ui.body.textContent).toBe("T1.0 · Olympian");
    expect(ui.copyText.textContent).toBe("Copy text");
    expect(ui.download.textContent).toBe("Download JSON");
    expect(ui.closer.getAttribute("aria-label")).toBe("Close");
  });

  it("rejects an empty download payload", () => {
    expect(() => downloadTranscriptJson("", "{}")).toThrow(/filename/);
    expect(() => downloadTranscriptJson("match.json", "  ")).toThrow(/filename/);
  });
});
