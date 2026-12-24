import { afterEach, describe, expect, it } from "vitest";
import { syncLobbyChoiceButton } from "../lobbyChoice.ts";
import html from "../../index.html?raw";

function button(): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  document.body.append(el);
  return el;
}

describe("lobby choice shade", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("keeps VS CPU selected while the seat picker is open", () => {
    const startCpu = button();
    syncLobbyChoiceButton(startCpu, true);
    expect(startCpu.classList.contains("is-selected")).toBe(true);
    expect(startCpu.getAttribute("aria-expanded")).toBe("true");
    syncLobbyChoiceButton(startCpu, false);
    expect(startCpu.classList.contains("is-selected")).toBe(false);
    expect(startCpu.getAttribute("aria-expanded")).toBe("false");
  });

  it("wires the lobby choice buttons to their pickers", () => {
    expect(html).toContain('id="start-cpu"');
    expect(html).toContain('aria-controls="cpu-picker"');
    expect(html).toContain('id="start-sim"');
    expect(html).toContain('aria-controls="oracle-picker"');
  });
});
