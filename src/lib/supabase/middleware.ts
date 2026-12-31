import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

/** Rute dostupne samo prijavljenim korisnicima. */
const PRIVATE = ["/dashboard", "/transactions", "/categories", "/budgets", "/recurring", "/debts", "/analytics", "/settings"];
/** Rute za prijavu/registraciju – prijavljen korisnik ide na dashboard. */
const AUTH_ONLY = ["/login", "/register", "/forgot-password"];

const matches = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Osvježava Supabase sesiju (kolačiće) pri svakom zahtjevu i štiti privatne rute.
 * Ovo je prva linija zaštite; druga je provjera u layoutu, a treća RLS u bazi.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response;

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Ne ubacivati kod između createServerClient i getClaims – inače se sesija može izgubiti.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  const redirect = (to: string, keepNext = false) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    if (keepNext) url.searchParams.set("next", path + request.nextUrl.search);
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!signedIn && matches(path, PRIVATE)) return redirect("/login", true);
  if (signedIn && matches(path, AUTH_ONLY)) return redirect("/dashboard");
  return response;
}
