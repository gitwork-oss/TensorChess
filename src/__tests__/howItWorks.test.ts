import { describe, expect, it } from "vitest";
import { catalogFor, setActiveLocale, t } from "../i18n/index.ts";
import {
  howItWorksCopyFrom,
  isHowItWorksOpen,
  paintHowItWorks,
  setHowItWorksOpen,
  type HowItWorksNodes,
} from "../howItWorks.ts";

function element(tag = "div"): HTMLElement {
  return document.createElement(tag);
}

function nodes(): HowItWorksNodes {
  const textOpener = element("button");
  textOpener.className = "how-link";
  return {
    root: element(),
    openers: [textOpener, element("button")],
    closer: element("button"),
    kicker: element("p"),
    title: element("h2"),
    lede: element("p"),
    lawKickers: [element("p"), element("p"), element("p")],
    lawLeads: [element("p"), element("p"), element("p")],
    lawBodies: [element("p"), element("p"), element("p")],
    playTitle: element("p"),
    playBody: element("p"),
    turnTitle: element("p"),
    turnChess: element("p"),
    turnBuy: element("p"),
    turnTwist: element("p"),
    winTitle: element("p"),
    winBody: element("p"),
    economyTitle: element("p"),
    economyBody: element("p"),
    lifeTitle: element("p"),
    lifeBody: element("p"),
    olympusTitle: element("p"),
    olympusBody: element("p"),
    godsTitle: element("p"),
    aresLine: element("p"),
    aphroditeLine: element("p"),
    athenaLine: element("p"),
    zeusLine: element("p"),
    modesTitle: element("p"),
    oracleBody: element("p"),
    cpuBody: element("p"),
    lanBody: element("p"),
  };
}

describe("how it works", () => {
  it("opens and closes the dialog", () => {
    const root = element();
    root.hidden = true;
    expect(isHowItWorksOpen(root)).toBe(false);
    setHowItWorksOpen(root, true);
    expect(isHowItWorksOpen(root)).toBe(true);
    expect(root.hidden).toBe(false);
    setHowItWorksOpen(root, false);
    expect(root.hidden).toBe(true);
  });

  it("paints English contest rules into the dialog", () => {
    setActiveLocale("en");
    const ui = nodes();
    paintHowItWorks(ui, howItWorksCopyFrom((key) => t(key)));
    expect(ui.title.textContent).toBe(catalogFor("en").how.title);
    expect(ui.lawLeads[0]?.textContent).toMatch(/Ivory/);
    expect(ui.lawBodies[1]?.textContent).toMatch(/blue/i);
    expect(ui.cpuBody.textContent).toMatch(/computer/i);
    expect(ui.lanBody.textContent).toMatch(/white/i);
    expect(ui.openers[0]?.textContent).toBe("How it works");
    expect(ui.closer.getAttribute("aria-label")).toBe("Close");
  });

  it("paints Greek how-it-works copy", () => {
    setActiveLocale("el");
    const ui = nodes();
    paintHowItWorks(ui, howItWorksCopyFrom((key) => t(key)));
    expect(ui.openers[0]?.textContent).toBe("Πώς λειτουργεί");
    expect(ui.title.textContent).toBe(catalogFor("el").how.title);
    setActiveLocale("en");
  });

  it("rejects a dialog that is missing a law", () => {
    const ui = nodes();
    ui.lawBodies = [element("p")];
    expect(() => paintHowItWorks(ui, howItWorksCopyFrom((key) => t(key)))).toThrow(
      /three laws/,
    );
  });
});
