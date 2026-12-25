import { t } from "./i18n/index.ts";
import type { PeerChatStatus } from "./match/peerChat.ts";

const MAX_TRANSCRIPT_LINES = 40;

export type PeerChatUi = {
  root: HTMLElement;
  summaryLabel: HTMLElement;
  badge: HTMLElement;
  empty: HTMLElement;
  log: HTMLElement;
  input: HTMLInputElement;
  send: HTMLButtonElement;
  form: HTMLFormElement;
  status: HTMLElement;
  retry: HTMLButtonElement;
};

export function bindPeerChatUi(root: HTMLElement): PeerChatUi {
  const summaryLabel = root.querySelector<HTMLElement>("#peer-chat-summary-label");
  const badge = root.querySelector<HTMLElement>("#peer-chat-badge");
  const empty = root.querySelector<HTMLElement>("#peer-chat-empty");
  const log = root.querySelector<HTMLElement>("#peer-chat-log");
  const input = root.querySelector<HTMLInputElement>("#peer-chat-input");
  const form = root.querySelector<HTMLFormElement>("#peer-chat-form");
  const send = root.querySelector<HTMLButtonElement>("#peer-chat-send");
  const status = root.querySelector<HTMLElement>("#peer-chat-status");
  const retry = root.querySelector<HTMLButtonElement>("#peer-chat-retry");
  if (!summaryLabel || !badge || !empty || !log || !input || !form || !send || !status || !retry) {
    throw new Error("Peer chat markup is missing");
  }
  return { root, summaryLabel, badge, empty, log, input, send, form, status, retry };
}

export function paintPeerChatCopy(ui: PeerChatUi): void {
  ui.summaryLabel.textContent = t("chat.title");
  ui.input.placeholder = t("chat.placeholder");
  ui.send.textContent = t("chat.send");
}

export function setPeerChatVisible(ui: PeerChatUi, visible: boolean): void {
  ui.root.hidden = !visible;
}

export function paintPeerChatStatus(
  ui: PeerChatUi,
  next: PeerChatStatus,
  options: { unavailableDetail: string | null },
): void {
  const disable = (): void => {
    ui.input.disabled = true;
    ui.send.disabled = true;
  };
  if (next === "open") {
    ui.status.hidden = true;
    ui.status.textContent = "";
    return;
  }
  if (next === "connecting") {
    ui.status.hidden = false;
    ui.status.textContent = t("chat.connecting");
    disable();
    return;
  }
  if (next === "unavailable") {
    ui.status.hidden = false;
    const detail = options.unavailableDetail;
    ui.status.textContent = detail ? `${t("chat.unavailable")} ${detail}` : t("chat.unavailable");
    disable();
    return;
  }
  ui.status.hidden = false;
  ui.status.textContent = t("chat.disconnected");
  disable();
}

export function appendPeerChatLine(ui: PeerChatUi, text: string, outgoing: boolean): void {
  const line = document.createElement("p");
  line.className = outgoing ? "peer-chat-line is-outgoing" : "peer-chat-line";
  line.textContent = text;
  ui.log.append(line);
  while (ui.log.childElementCount > MAX_TRANSCRIPT_LINES) {
    ui.log.firstElementChild?.remove();
  }
  ui.log.scrollTop = ui.log.scrollHeight;
}

export function clearPeerChatLog(ui: PeerChatUi): void {
  ui.log.replaceChildren();
  ui.input.value = "";
}