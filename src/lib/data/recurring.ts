import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toNum } from "@/lib/utils/format";
import type { RecurringTransaction } from "@/types/database";

export async function listRecurring(): Promise<RecurringTransaction[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring_transactions")
    .select("*")
    .order("is_active", { ascending: false })
    .order("next_run");
  if (error) throw error;
  return (data ?? []).map((r) => ({ ...r, amount: toNum(r.amount) }));
}
