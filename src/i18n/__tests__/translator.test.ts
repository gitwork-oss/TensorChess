import { describe, expect, it } from "vitest";
import { COPY } from "../../../engine/src/index.ts";
import { LOCALE_STORAGE_KEY } from "../locales.ts";
import {
  bootLocale,
  catalogFor,
  chooseLocale,
  currentLocale,
  displaySeatName,
  godDomain,
  setActiveLocale,
  t,
} from "../translator.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem(key: string): string | null {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] ?? null : null;
    },
    setItem(key: string, value: string): void {
      data[key] = value;
    },
  };
}

describe("translator", () => {
  it("boots and switches locales through storage", () => {
    const storage = memoryStorage();
    expect(bootLocale(storage)).toBe("en");
    expect(currentLocale()).toBe("en");
    expect(chooseLocale(storage, "fr")).toBe("fr");
    expect(storage.getItem(LOCALE_STORAGE_KEY)).toBe("fr");
    setActiveLocale("en");
    expect(catalogFor("en").copy.players.white).toBeTruthy();
    expect(() => catalogFor("de" as never)).toThrow(/unknown locale/);
  });

  it("translates keys and god domains", () => {
    setActiveLocale("en");
    expect(t("copy.players.white")).toBe(COPY.players.white);
    expect(godDomain(0)).toMatch(/\S+/);
    expect(() => godDomain(9)).toThrow(/unknown tetrahedron face/);
  });

  it("rewrites saved seat names into the active locale", () => {
    setActiveLocale("en");
    expect(displaySeatName(COPY.players.white)).toBe(t("copy.players.white"));
    expect(displaySeatName("Custom Player")).toBe("Custom Player");
    setActiveLocale("fr");
    expect(displaySeatName(COPY.simulation.white)).toBe(t("copy.simulation.white"));
    setActiveLocale("en");
  });
});