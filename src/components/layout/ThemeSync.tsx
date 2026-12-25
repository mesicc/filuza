"use client";

import { useEffect } from "react";
import { THEME_COOKIE, applyTheme } from "@/lib/theme";
import type { ThemeMode } from "@/types/database";

/** Tema je sačuvana u profilu; na novom uređaju se kolačić usklađuje s bazom. */
export function ThemeSync({ theme }: { theme: ThemeMode }) {
  useEffect(() => {
    const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=(light|dark|system)`));
    if (m?.[1] !== theme) applyTheme(theme);
  }, [theme]);
  return null;
}
