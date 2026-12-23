export {
  DEFAULT_LOCALE,
  LOCALES,
  LOCALE_STORAGE_KEY,
  assertAppLocale,
  htmlLang,
  isAppLocale,
  readStoredLocale,
  resolveLocale,
  writeStoredLocale,
  type AppLocale,
} from "./locales.ts";
export {
  bootLocale,
  catalogFor,
  chooseLocale,
  currentLocale,
  displaySeatName,
  godDomain,
  setActiveLocale,
  t,
} from "./translator.ts";
