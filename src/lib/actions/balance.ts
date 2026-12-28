"use server";

import { revalidatePath } from "next/cache";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { todayISO } from "@/lib/utils/dates";
import { balanceSchema, type BalanceInput } from "@/lib/validations/balance";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

const t = bs.balance;

/** Postavlja ručno stanje; dalje se stanje računa od tog iznosa. */
export async function setBalance(input: BalanceInput): Promise<ActionResult> {
  const parsed = balanceSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (parsed.data.on > todayISO()) return fail(t.futureDate, { on: t.futureDate });
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase
    .from("user_settings")
    .update({ balance_anchor: parsed.data.amount, balance_anchor_on: parsed.data.on })
    .eq("user_id", ctx.userId);
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, t.saved);
}

/** Vraća automatsko računanje (svi prihodi − svi rashodi). */
export async function resetBalance(): Promise<ActionResult> {
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase
    .from("user_settings")
    .update({ balance_anchor: null, balance_anchor_on: null })
    .eq("user_id", ctx.userId);
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, t.resetDone);
}
