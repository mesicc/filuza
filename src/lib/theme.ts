import type { ThemeMode } from "@/types/database";

export const THEME_COOKIE = "fz-theme";

/**
 * Skripta u <head> koja prije iscrtavanja postavlja klasu `dark` na <html>
 * (iz kolačića; zadano svijetla, „system“ prati postavku uređaja). Sprječava bljesak svijetle teme.
 */
export const THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark|system)/);var t=m?m[1]:"light";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

/** Primjena teme u pregledniku odmah nakon promjene u Postavkama. */
export function applyTheme(theme: ThemeMode) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}
