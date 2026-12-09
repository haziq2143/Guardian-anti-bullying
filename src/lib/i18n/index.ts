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
export { formatTemplate, normalizeLocale } from "./utils";

export const DICTIONARIES: Record<Locale, TranslationDict> = {
  en,
  id,
};

export function getDictionary(locale: Locale): TranslationDict {
  return DICTIONARIES[locale] ?? en;
}
