import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toNum } from "@/lib/utils/format";
import type { Budget } from "@/types/database";

export async function listBudgets(): Promise<Budget[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("budgets").select("*").order("created_at");
  if (error) throw error;
  return (data ?? []).map((b) => ({ ...b, amount: toNum(b.amount) }));
}

export type BudgetLevel = "ok" | "warn" | "over";

export interface BudgetProgress {
  id: string;
  categoryId: string | null;
  limit: number;
  spent: number;
  remaining: number;
  /** Može biti > 100. */
  pct: number;
  level: BudgetLevel;
}

/** Upozorenje na 80% i prekoračenje iznad 100%. */
export function budgetProgress(b: Pick<Budget, "id" | "category_id" | "amount">, spent: number): BudgetProgress {
  const limit = toNum(b.amount);
  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  return {
    id: b.id,
    categoryId: b.category_id,
    limit,
    spent,
    remaining: limit - spent,
    pct,
    level: pct > 100 ? "over" : pct >= 80 ? "warn" : "ok",
  };
}
