import { createTranslator } from "use-intl/core";
import { COPY } from "../../engine/src/index.ts";
import el from "../../messages/el.json";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import fr from "../../messages/fr.json";
import pl from "../../messages/pl.json";
import ru from "../../messages/ru.json";
import zh from "../../messages/zh.json";
import {
  DEFAULT_LOCALE,
  LOCALES,
  htmlLang,
  resolveLocale,
  writeStoredLocale,
  type AppLocale,
} from "./locales.ts";

export type Messages = typeof en;

const CATALOGS: Record<AppLocale, Messages> = {
  en,
  fr,
  es,
  zh,
  ru,
  pl,
  el,
};

type Translator = ReturnType<typeof createTranslator<Messages>>;

let activeLocale: AppLocale = DEFAULT_LOCALE;
let translator: Translator = createTranslator({
  locale: htmlLang(DEFAULT_LOCALE),
  messages: CATALOGS[DEFAULT_LOCALE],
});

export function catalogFor(locale: AppLocale): Messages {
  const catalog = CATALOGS[locale];
  if (!catalog) {
    throw new Error(`unknown locale: ${locale}`);
  }
  return catalog;
}

export function currentLocale(): AppLocale {
  return activeLocale;
}

export function setActiveLocale(locale: AppLocale): void {
  activeLocale = locale;
  translator = createTranslator({
    locale: htmlLang(locale),
    messages: catalogFor(locale),
  });
  if (typeof document !== "undefined") {
    document.documentElement.lang = htmlLang(locale);
  }
}

export function bootLocale(storage: Pick<Storage, "getItem">): AppLocale {
  const locale = resolveLocale(storage);
  setActiveLocale(locale);
  return locale;
}

export function chooseLocale(storage: Pick<Storage, "setItem">, locale: string): AppLocale {
  const next = writeStoredLocale(storage, locale);
  setActiveLocale(next);
  return next;
}

export function t(key: string, values?: Record<string, string | number>): string {
  return translator(key as never, values as never);
}

export function displaySeatName(name: string): string {
  for (const locale of LOCALES) {
    const catalog = catalogFor(locale);
    if (name === catalog.copy.players.white || name === COPY.players.white) {
      return t("copy.players.white");
    }
    if (name === catalog.copy.players.black || name === COPY.players.black) {
      return t("copy.players.black");
    }
    if (name === catalog.copy.simulation.white || name === COPY.simulation.white) {
      return t("copy.simulation.white");
    }
    if (name === catalog.copy.simulation.black || name === COPY.simulation.black) {
      return t("copy.simulation.black");
    }
  }
  return name;
}

export function godDomain(face: number): string {
  if (face !== 0 && face !== 1 && face !== 2 && face !== 3) {
    throw new Error(`unknown tetrahedron face: ${face}`);
  }
  return t(`gods.${face}.domain`);
}
