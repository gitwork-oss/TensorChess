import { describe, expect, it } from "vitest";
import { COPY } from "../../../engine/src/index.ts";
import { LOCALES } from "../locales.ts";
import { catalogFor, setActiveLocale, t, type Messages } from "../translator.ts";

function flatten(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value === "string") {
    return { [prefix]: value };
  }
  if (!value || typeof value !== "object") {
    throw new Error(`catalog leaf ${prefix} must be a string`);
  }
  const out: Record<string, string> = {};
  for (const [key, child] of Object.entries(value)) {
    const next = prefix ? `${prefix}.${key}` : key;
    Object.assign(out, flatten(child, next));
  }
  return out;
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();
}

const english = flatten(catalogFor("en"));

describe("message catalogs", () => {
  it("keeps the English catalog aligned with extractable COPY", () => {
    expect(catalogFor("en").copy).toEqual(COPY);
    expect(catalogFor("en").copy.hint).toBe(catalogFor("en").hint.playDesktop);
  });

  it("has the same keys and placeholders in every locale", () => {
    for (const locale of LOCALES) {
      const messages = flatten(catalogFor(locale) as Messages);
      expect(Object.keys(messages).sort(), locale).toEqual(Object.keys(english).sort());
      for (const [key, value] of Object.entries(messages)) {
        expect(value.trim(), `${locale}.${key} is empty`).not.toBe("");
        expect(placeholders(value), `${locale}.${key} placeholders`).toEqual(
          placeholders(english[key] ?? ""),
        );
        expect(value, `${locale}.${key}`).not.toContain("\u2014");
      }
    }
  });

  it("translates a known lobby string in Greek", () => {
    setActiveLocale("el");
    expect(t("copy.lobby.simulate")).toBe("Ρώτα το μαντείο");
    setActiveLocale("en");
    expect(t("copy.lobby.simulate")).toBe(COPY.lobby.simulate);
  });
});
