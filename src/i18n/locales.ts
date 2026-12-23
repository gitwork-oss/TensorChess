export const LOCALES = ["en", "fr", "es", "zh", "ru", "pl", "el"] as const;

export type AppLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "en";

export const LOCALE_STORAGE_KEY = "tensorchess.locale";

const LOCALE_SET = new Set<string>(LOCALES);

export function isAppLocale(value: string): value is AppLocale {
  return LOCALE_SET.has(value);
}

export function htmlLang(locale: string): string {
  if (locale === "zh") {
    return "zh-Hans";
  }
  if (isAppLocale(locale)) {
    return locale;
  }
  throw new Error(`unknown locale: ${locale}`);
}

export function assertAppLocale(value: string): AppLocale {
  if (!isAppLocale(value)) {
    throw new Error(`unknown locale: ${value}`);
  }
  return value;
}

type LocaleReader = Pick<Storage, "getItem">;
type LocaleWriter = Pick<Storage, "setItem">;

export function readStoredLocale(storage: LocaleReader): AppLocale | null {
  const value = storage.getItem(LOCALE_STORAGE_KEY);
  if (value === null) {
    return null;
  }
  return assertAppLocale(value);
}

export function writeStoredLocale(storage: LocaleWriter, locale: string): AppLocale {
  const next = assertAppLocale(locale);
  storage.setItem(LOCALE_STORAGE_KEY, next);
  return next;
}

export function resolveLocale(storage: LocaleReader): AppLocale {
  return readStoredLocale(storage) ?? DEFAULT_LOCALE;
}
