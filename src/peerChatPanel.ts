import { t } from "./i18n/index.ts";
import type { PeerChatStatus } from "./match/peerChat.ts";
import {
  appendPeerChatLine,
  bindPeerChatUi,
  clearPeerChatLog,
  paintPeerChatCopy,
  paintPeerChatStatus,
  setPeerChatVisible,
  type PeerChatUi,
} from "./peerChatUi.ts";

export type PeerChatPanelOptions = {
  root: HTMLElement;
  onRetry: () => void;
};

export class PeerChatPanel {
  readonly ui: PeerChatUi;
  private unread = 0;
  private matchFrozen = false;
  private showRetry = false;
  private linkStatus: PeerChatStatus = "closed";

  constructor(options: PeerChatPanelOptions) {
    this.ui = bindPeerChatUi(options.root);
    this.ui.retry.addEventListener("click", () => {
      options.onRetry();
    });
    const details = this.details();
    details.addEventListener("toggle", () => {
      if (details.open) {
        this.clearUnread();
        void this.ui.input.focus({ preventScroll: true });
      }
    });
  }

  paintCopy(): void {
    paintPeerChatCopy(this.ui);
    this.ui.retry.textContent = t("chat.retry");
    this.ui.input.setAttribute("aria-label", t("chat.inputLabel"));
    this.syncEmpty();
    this.syncRetry();
    this.syncUnread();
  }

  setVisible(visible: boolean): void {
    setPeerChatVisible(this.ui, visible);
    if (!visible) {
      this.resetSessionUi();
    }
  }

  setSummaryTitle(title: string): void {
    this.ui.summaryLabel.textContent = title;
  }

  setMatchFrozen(frozen: boolean): void {
    this.matchFrozen = frozen;
    if (frozen && this.ui.root instanceof HTMLDetailsElement) {
      this.ui.root.open = false;
    }
    this.syncComposition();
  }

  handleStatus(status: PeerChatStatus): void {
    this.linkStatus = status;
    this.showRetry = status === "unavailable";
    paintPeerChatStatus(this.ui, status, {
      unavailableDetail: this.showRetry ? t("chat.unavailableHint") : null,
    });
    this.syncRetry();
    const details = this.details();
    if (status === "open") {
      details.classList.add("is-chat-ready");
      this.syncEmpty();
    } else {
      details.classList.remove("is-chat-ready");
    }
    this.syncComposition();
  }

  appendOutgoing(text: string): void {
    this.hideEmpty();
    appendPeerChatLine(this.ui, text, true);
  }

  appendIncoming(text: string, speaker: string): void {
    this.hideEmpty();
    const line = speaker.length > 0 ? `${speaker}: ${text}` : text;
    const details = this.details();
    const wasClosed = !details.open;
    appendPeerChatLine(this.ui, line, false);
    if (wasClosed) {
      details.open = true;
      this.clearUnread();
      details.classList.add("is-chat-pulse");
      window.setTimeout(() => {
        details.classList.remove("is-chat-pulse");
      }, 1200);
      void this.ui.input.focus({ preventScroll: true });
      return;
    }
    if (document.activeElement !== this.ui.input) {
      this.unread += 1;
      this.syncUnread();
    }
  }

  isSendReady(): boolean {
    return this.linkStatus === "open" && !this.matchFrozen;
  }

  resetSessionUi(): void {
    this.unread = 0;
    this.showRetry = false;
    this.matchFrozen = false;
    this.linkStatus = "closed";
    clearPeerChatLog(this.ui);
    const details = this.details();
    details.open = false;
    details.classList.remove("is-chat-ready", "is-chat-pulse");
    this.syncEmpty();
    this.syncRetry();
    this.syncUnread();
    paintPeerChatStatus(this.ui, "closed", { unavailableDetail: null });
  }

  private details(): HTMLDetailsElement {
    if (!(this.ui.root instanceof HTMLDetailsElement)) {
      throw new Error("Peer chat root must be a details element");
    }
    return this.ui.root;
  }

  private clearUnread(): void {
    this.unread = 0;
    this.syncUnread();
  }

  private syncUnread(): void {
    const badge = this.ui.badge;
    if (this.unread <= 0) {
      badge.hidden = true;
      badge.textContent = "";
      this.details().classList.remove("has-unread");
      return;
    }
    badge.hidden = false;
    badge.textContent = String(this.unread);
    badge.setAttribute("aria-label", t("chat.unread", { count: this.unread }));
    this.details().classList.add("has-unread");
  }

  private syncRetry(): void {
    this.ui.retry.hidden = !this.showRetry || this.matchFrozen;
  }

  private syncEmpty(): void {
    const show =
      this.details().classList.contains("is-chat-ready") && this.ui.log.childElementCount === 0;
    this.ui.empty.hidden = !show;
    if (show) {
      this.ui.empty.textContent = t("chat.empty");
    }
  }

  private hideEmpty(): void {
    this.ui.empty.hidden = true;
  }

  private syncComposition(): void {
    const blocked = !this.isSendReady();
    this.ui.input.disabled = blocked;
    this.ui.send.disabled = blocked;
  }
}