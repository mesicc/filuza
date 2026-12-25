import type { Locale } from "@/types/database";
import { bs, type Dictionary } from "./dictionaries/bs";

export type { Dictionary };

/**
 * Dostupni jezici. Za engleski: napravi `dictionaries/en.ts` (`export const en: Dictionary = {...}`),
 * dodaj ga ovdje i omogući opciju u Postavkama.
 */
const DICTIONARIES: Partial<Record<Locale, Dictionary>> = { bs };

export const DEFAULT_LOCALE: Locale = "bs";
export const AVAILABLE_LOCALES: { value: Locale; label: string; ready: boolean }[] = [
  { value: "bs", label: "Bosanski / Hrvatski", ready: true },
  { value: "en", label: "English", ready: false },
];

export function getDictionary(locale: Locale | null | undefined = DEFAULT_LOCALE): Dictionary {
  return DICTIONARIES[locale ?? DEFAULT_LOCALE] ?? bs;
}
