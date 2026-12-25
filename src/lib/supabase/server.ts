import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/**
 * Supabase klijent za Server Components, Server Actions i Route Handlere.
 * Radi u ime prijavljenog korisnika (njegov JWT iz kolačića) – RLS vrijedi.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component ne smije postavljati kolačiće; sesiju osvježava middleware.
        }
      },
    },
  });
}
