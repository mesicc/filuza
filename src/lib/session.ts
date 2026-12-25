import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDictionary } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { CurrencyCode, Locale, ThemeMode } from "@/types/database";

export interface SessionUser {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
}

/**
 * Prijavljeni korisnik, jednom po zahtjevu. `getClaims()` provjerava potpis JWT-a
 * lokalno (javnim ključem projekta, keširanim), pa nema mrežnog poziva na svakoj
 * stranici; ako projekat koristi stari simetrični ključ, sam pita Auth server.
 */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    user_metadata: (claims.user_metadata as Record<string, unknown> | undefined) ?? {},
  };
});

export interface AppContext {
  userId: string;
  email: string;
  fullName: string;
  currency: CurrencyCode;
  locale: Locale;
  theme: ThemeMode;
}

/**
 * Korisnik + profil + postavke. Neprijavljen korisnik ide na /login.
 * Koristi se u layoutu i stranicama privatnog dijela.
 */
export const getAppContext = cache(async (): Promise<AppContext> => {
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const [{ data: profile }, { data: settings }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("user_settings").select("currency, locale, theme").eq("user_id", user.id).maybeSingle(),
  ]);
  return {
    userId: user.id,
    email: user.email,
    fullName: profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? "",
    currency: settings?.currency ?? "BAM",
    locale: settings?.locale ?? "bs",
    theme: settings?.theme ?? "light",
  };
});

/** Rječnik za jezik prijavljenog korisnika (Server Components). */
export async function getT() {
  const ctx = await getAppContext();
  return getDictionary(ctx.locale);
}
