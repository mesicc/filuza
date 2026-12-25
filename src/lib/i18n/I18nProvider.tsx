"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { CurrencyCode, Locale } from "@/types/database";
import { getDictionary, type Dictionary } from "./index";

interface Ctx {
  t: Dictionary;
  locale: Locale;
  currency: CurrencyCode;
}

const I18nCtx = createContext<Ctx>({ t: getDictionary("bs"), locale: "bs", currency: "BAM" });

/** Jezik i valuta korisnika za Client Components. */
export function I18nProvider({ locale, currency, children }: { locale: Locale; currency: CurrencyCode; children: ReactNode }) {
  return <I18nCtx.Provider value={{ t: getDictionary(locale), locale, currency }}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);
export const useT = () => useContext(I18nCtx).t;
