import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { toNum } from "@/lib/utils/format";
import type { Category } from "@/types/database";

/** Sve kategorije korisnika (RLS vraća samo njegove), prvo rashodi pa prihodi. */
export const listCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("type", { ascending: false })
    .order("is_default", { ascending: false })
    .order("name");
  if (error) throw error;
  return data ?? [];
});

export async function getCategoryUsage(): Promise<Record<string, { tx: number; recurring: number }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("category_usage");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((r) => [r.category_id, { tx: toNum(r.tx_count), recurring: toNum(r.recurring_count) }]));
}
