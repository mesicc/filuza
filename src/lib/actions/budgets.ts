"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { budgetSchema, type BudgetInput } from "@/lib/validations/budget";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

const t = bs.budgets;

/** Kreira budžet ili mijenja postojeći za istu kategoriju (jedan po kategoriji, jedan ukupni). */
export async function saveBudget(input: BudgetInput): Promise<ActionResult> {
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { category_id, amount } = parsed.data;

  let q = ctx.supabase.from("budgets").select("id");
  q = category_id ? q.eq("category_id", category_id) : q.is("category_id", null);
  const { data: existing, error: findErr } = await q.maybeSingle();
  if (findErr) return dbError(findErr);

  const { error } = existing
    ? await ctx.supabase.from("budgets").update({ amount }).eq("id", existing.id)
    : await ctx.supabase.from("budgets").insert({ category_id, amount });
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, t.saved);
}

export async function deleteBudget(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("budgets").delete().eq("id", id);
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, t.deleted);
}
