import type { Locale } from "./types";

/**
 * Locale helpers intentionally live outside the dictionary barrel so client
 * components can use them without bundling both translation dictionaries.
 */
export function normalizeLocale(input: unknown): Locale {
  return input === "id" ? "id" : "en";
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
