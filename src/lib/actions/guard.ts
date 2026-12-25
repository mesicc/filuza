import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Supabase klijent + id prijavljenog korisnika za Server Actions.
 * `null` kad sesija ne postoji – akcija tada ne radi ništa.
 */
export async function authed() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return { supabase, userId: data.user.id };
}
