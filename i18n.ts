import jaCatalog from "./locales/ja.json";
import enCatalog from "./locales/en.json";

export type UiLanguage = "ja" | "en";
export type MessageValue = string | { one: string; other: string };

export const LANGUAGE_OPTIONS: Record<UiLanguage, string> = { ja: "日本語", en: "English" };

export function browserLanguage(): UiLanguage {
  const languages = typeof navigator === "undefined" ? [] : [...(navigator.languages ?? []), navigator.language];
  return languages.some((language) => /^ja(?:-|$)/i.test(language)) ? "ja" : "en";
}

const messages: Record<UiLanguage, Record<string, MessageValue>> = { ja: jaCatalog, en: enCatalog };

export function translate(key: string, language: string, variables: Record<string, string | number> = {}): string {
  const locale: UiLanguage = /^ja(?:-|$)/i.test(language) ? "ja" : "en";
  const english = messages.en[key];
  const value = messages[locale][key] ?? english;
  if (!value) return key;
  let message: string;
  if (typeof value === "string") message = value;
  else {
    const count = Number(variables.count ?? 0);
    const category = new Intl.PluralRules(locale).select(count) === "one" ? "one" : "other";
    message = value[category];
  }
  return message.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, name: string) => String(variables[name] ?? ""));
}
