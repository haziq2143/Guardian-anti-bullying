import { en } from "./en";
import { id } from "./id";
import type { Locale, TranslationDict } from "./types";

export type {
  Locale,
  TranslationDict,
  LocalizedEmergencyContact,
  LocalizedLearningPath,
  LocalizedSupportGuide,
} from "./types";

export const DICTIONARIES: Record<Locale, TranslationDict> = {
  en,
  id,
};

export function normalizeLocale(input: unknown): Locale {
  return input === "id" ? "id" : "en";
}

export function getDictionary(locale: Locale): TranslationDict {
  return DICTIONARIES[locale] ?? en;
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
