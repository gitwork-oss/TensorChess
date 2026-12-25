import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setActiveLocale } from "../i18n/translator.ts";
import { PeerChatPanel } from "../peerChatPanel.ts";

function mountPeerChatMarkup(): HTMLElement {
  const root = document.createElement("details");
  root.id = "peer-chat";
  root.innerHTML = `
    <summary id="peer-chat-summary">
      <span id="peer-chat-summary-label"></span>
      <span id="peer-chat-badge" class="peer-chat-badge" hidden></span>
    </summary>
    <div id="peer-chat-panel" class="peer-chat-panel">
      <p id="peer-chat-empty" class="peer-chat-empty" hidden></p>
      <div id="peer-chat-log" class="peer-chat-log" role="log"></div>
      <form id="peer-chat-form" class="peer-chat-form">
        <input id="peer-chat-input" type="text" maxlength="500" />
        <button id="peer-chat-send" type="submit">Send</button>
      </form>
      <p id="peer-chat-status" class="peer-chat-status" hidden></p>
      <button type="button" id="peer-chat-retry" class="peer-chat-retry" hidden>Retry</button>
    </div>
  `;
  document.body.append(root);
  return root;
}

describe("peer chat panel", () => {
  beforeEach(() => {
    setActiveLocale("en");
  });

  afterEach(() => {
    setActiveLocale("en");
  });

  it("opens and focuses when a message arrives while collapsed", () => {
    const root = mountPeerChatMarkup();
    const panel = new PeerChatPanel({ root, onRetry: () => {} });
    panel.paintCopy();
    panel.handleStatus("open");
    expect((root as HTMLDetailsElement).open).toBe(false);
    panel.appendIncoming("Good luck", "Hades");
    expect((root as HTMLDetailsElement).open).toBe(true);
    expect(panel.ui.log.textContent).toContain("Good luck");
    root.remove();
  });

  it("increments unread when open but input is not focused", () => {
    const root = mountPeerChatMarkup();
    const panel = new PeerChatPanel({ root, onRetry: () => {} });
    panel.paintCopy();
    panel.handleStatus("open");
    (root as HTMLDetailsElement).open = true;
    panel.ui.log.focus();
    panel.appendIncoming("Ping", "Ada");
    expect(panel.ui.badge.hidden).toBe(false);
    expect(panel.ui.badge.textContent).toBe("1");
    root.remove();
  });

  it("calls retry when the retry control is clicked", () => {
    const root = mountPeerChatMarkup();
    const onRetry = vi.fn();
    const panel = new PeerChatPanel({ root, onRetry });
    panel.handleStatus("unavailable");
    expect(panel.ui.retry.hidden).toBe(false);
    panel.ui.retry.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    root.remove();
  });
});