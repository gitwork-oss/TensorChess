export type TranscriptOverlayNodes = {
  root: HTMLElement;
  card: HTMLElement;
  closer: HTMLElement;
  kicker: HTMLElement;
  title: HTMLElement;
  body: HTMLElement;
  copyText: HTMLButtonElement;
  copyJson: HTMLButtonElement;
  download: HTMLButtonElement;
};

export type TranscriptOverlayCopy = {
  close: string;
  kicker: string;
  title: string;
  copyText: string;
  copyJson: string;
  download: string;
};

export function isTranscriptOpen(root: HTMLElement): boolean {
  return !root.hidden;
}

export function setTranscriptOpen(root: HTMLElement, open: boolean): void {
  root.hidden = !open;
}

export function paintTranscriptOverlay(
  nodes: TranscriptOverlayNodes,
  copy: TranscriptOverlayCopy,
  text: string,
): void {
  nodes.closer.setAttribute("aria-label", copy.close);
  nodes.closer.setAttribute("title", copy.close);
  nodes.kicker.textContent = copy.kicker;
  nodes.title.textContent = copy.title;
  nodes.body.textContent = text;
  nodes.copyText.textContent = copy.copyText;
  nodes.copyJson.textContent = copy.copyJson;
  nodes.download.textContent = copy.download;
}

export function transcriptOverlayCopyFrom(
  read: (key: string) => string,
): TranscriptOverlayCopy {
  return {
    close: read("copy.transcript.close"),
    kicker: read("copy.transcript.kicker"),
    title: read("copy.transcript.title"),
    copyText: read("copy.transcript.copyText"),
    copyJson: read("copy.transcript.copyJson"),
    download: read("copy.transcript.download"),
  };
}

export function downloadTranscriptJson(filename: string, json: string): void {
  if (filename.trim() === "" || json.trim() === "") {
    throw new Error("transcript download needs a filename and JSON");
  }
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
