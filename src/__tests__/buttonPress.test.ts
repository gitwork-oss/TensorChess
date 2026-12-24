import { afterEach, describe, expect, it } from "vitest";
import { bindButtonPress, pressableFromEventTarget } from "../buttonPress.ts";

function button(label = "Go"): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  document.body.append(el);
  return el;
}

function pointer(
  type: string,
  target: EventTarget,
  init: PointerEventInit = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerId: 1,
      button: 0,
      ...init,
    }),
  );
}

describe("button press state", () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    while (cleanups.length > 0) {
      cleanups.pop()?.();
    }
    document.body.replaceChildren();
  });

  it("marks a button pressed on pointer down and clears it on release", () => {
    const go = button();
    cleanups.push(bindButtonPress(document));
    pointer("pointerdown", go);
    expect(go.classList.contains("is-pressed")).toBe(true);
    pointer("pointerup", window);
    expect(go.classList.contains("is-pressed")).toBe(false);
  });

  it("clears a stuck press on pointer cancel", () => {
    const go = button();
    cleanups.push(bindButtonPress(document));
    pointer("pointerdown", go);
    pointer("pointercancel", window);
    expect(go.classList.contains("is-pressed")).toBe(false);
  });

  it("lifts the pressed shade when the pointer slides off, then restores it on return", () => {
    const go = button();
    const away = document.createElement("div");
    document.body.append(away);
    cleanups.push(bindButtonPress(document));
    pointer("pointerdown", go);
    pointer("pointermove", away);
    expect(go.classList.contains("is-pressed")).toBe(false);
    pointer("pointermove", go);
    expect(go.classList.contains("is-pressed")).toBe(true);
    pointer("pointerup", window);
    expect(go.classList.contains("is-pressed")).toBe(false);
  });

  it("ignores disabled buttons and non-button targets", () => {
    const go = button();
    go.disabled = true;
    const label = document.createElement("p");
    document.body.append(label);
    cleanups.push(bindButtonPress(document));
    pointer("pointerdown", go);
    pointer("pointerdown", label);
    expect(go.classList.contains("is-pressed")).toBe(false);
    expect(pressableFromEventTarget(label)).toBeNull();
  });

  it("presses from a child node and from keyboard hold", () => {
    const go = button();
    const icon = document.createElement("span");
    go.append(icon);
    cleanups.push(bindButtonPress(document));
    pointer("pointerdown", icon);
    expect(go.classList.contains("is-pressed")).toBe(true);
    pointer("pointerup", window);

    go.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: " " }));
    expect(go.classList.contains("is-pressed")).toBe(true);
    go.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, key: " " }));
    expect(go.classList.contains("is-pressed")).toBe(false);
  });

  it("clears press state when the window loses focus", () => {
    const go = button();
    cleanups.push(bindButtonPress(document));
    pointer("pointerdown", go);
    window.dispatchEvent(new Event("blur"));
    expect(go.classList.contains("is-pressed")).toBe(false);
  });

  it("unbinds listeners so later presses do nothing", () => {
    const go = button();
    const unbind = bindButtonPress(document);
    unbind();
    pointer("pointerdown", go);
    expect(go.classList.contains("is-pressed")).toBe(false);
  });
});
