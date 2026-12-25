import { describe, expect, it } from "vitest";
import {
  INFINITY_CREDIT_MARQUEE_CLASS,
  syncInfinityCreditMarquee,
} from "../infinityCreditMarquee.ts";

function marqueePair(text: string, frameWidth: number): { frame: HTMLDivElement; credit: HTMLSpanElement } {
  const frame = document.createElement("div");
  frame.className = INFINITY_CREDIT_MARQUEE_CLASS;
  const credit = document.createElement("span");
  credit.className = "infinity-credit";
  credit.textContent = text;
  frame.append(credit);
  document.body.append(frame);
  Object.defineProperty(frame, "clientWidth", { configurable: true, value: frameWidth });
  Object.defineProperty(credit, "scrollWidth", {
    configurable: true,
    value: text.length * 8,
  });
  return { frame, credit };
}

describe("infinity credit marquee", () => {
  it("marks overflow and sets shift distance", () => {
    const { frame, credit } = marqueePair("A long artist and title line", 120);
    syncInfinityCreditMarquee(frame, credit);
    expect(frame.classList.contains("is-overflow")).toBe(true);
    expect(credit.style.getPropertyValue("--credit-shift")).not.toBe("");
    frame.remove();
  });

  it("clears overflow styling for short credits", () => {
    const { frame, credit } = marqueePair("Short", 200);
    syncInfinityCreditMarquee(frame, credit);
    expect(frame.classList.contains("is-overflow")).toBe(false);
    expect(credit.style.getPropertyValue("--credit-shift")).toBe("");
    frame.remove();
  });
});