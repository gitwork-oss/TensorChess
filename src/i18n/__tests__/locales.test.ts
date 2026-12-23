import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  htmlLang,
  readStoredLocale,
  resolveLocale,
  writeStoredLocale,
} from "../locales.ts";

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

describe("locale storage", () => {
  it("defaults to English when nothing is stored", () => {
    expect(resolveLocale(memoryStorage())).toBe(DEFAULT_LOCALE);
    expect(readStoredLocale(memoryStorage())).toBeNull();
  });

  it("accepts only the seven supported locales", () => {
    const storage = memoryStorage();
    expect(writeStoredLocale(storage, "el")).toBe("el");
    expect(readStoredLocale(storage)).toBe("el");
    expect(() => writeStoredLocale(storage, "de")).toThrow(/unknown locale/);
  });

  it("throws when the stored locale is unknown", () => {
    const storage = memoryStorage({ [LOCALE_STORAGE_KEY]: "de" });
    expect(() => readStoredLocale(storage)).toThrow(/unknown locale/);
    expect(() => resolveLocale(storage)).toThrow(/unknown locale/);
  });

  it("maps Chinese to zh-Hans", () => {
    expect(htmlLang("zh")).toBe("zh-Hans");
    expect(htmlLang("fr")).toBe("fr");
    expect(() => htmlLang("de")).toThrow(/unknown locale/);
  });
});
