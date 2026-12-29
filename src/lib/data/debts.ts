import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toNum } from "@/lib/utils/format";
import type { Debt } from "@/types/database";

/** Svi dugovi korisnika: otvoreni prvi (po roku), zatim vraćeni. */
export async function listDebts(): Promise<Debt[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .order("settled_on", { ascending: false, nullsFirst: true })
    .order("due_on", { ascending: true, nullsFirst: false })
    .order("incurred_on", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((d) => ({ ...d, amount: toNum(d.amount) }));
}

export interface DebtTotals {
  /** Koliko meni duguju (otvoreno). */
  receivable: number;
  /** Koliko ja dugujem (otvoreno). */
  payable: number;
  receivableCount: number;
  payableCount: number;
}

export function debtTotals(debts: Pick<Debt, "kind" | "amount" | "settled_on">[]): DebtTotals {
  const out: DebtTotals = { receivable: 0, payable: 0, receivableCount: 0, payableCount: 0 };
  for (const d of debts) {
    if (d.settled_on) continue;
    const a = toNum(d.amount);
    if (d.kind === "receivable") {
      out.receivable += a;
      out.receivableCount++;
    } else {
      out.payable += a;
      out.payableCount++;
    }
  }
  out.receivable = Math.round(out.receivable * 100) / 100;
  out.payable = Math.round(out.payable * 100) / 100;
  return out;
}
