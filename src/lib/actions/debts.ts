"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { todayISO } from "@/lib/utils/dates";
import { debtSchema, type DebtInput } from "@/lib/validations/debt";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

const t = bs.debts;
const isId = (id: string) => z.uuid().safeParse(id).success;

function done(message: string): ActionResult {
  revalidatePath("/", "layout");
  return ok(undefined, message);
}

export async function createDebt(input: DebtInput): Promise<ActionResult> {
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("debts").insert(parsed.data);
  if (error) return dbError(error);
  return done(t.saved);
}

export async function updateDebt(id: string, input: DebtInput): Promise<ActionResult> {
  if (!isId(id)) return fail(bs.common.genericError);
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.from("debts").update(parsed.data).eq("id", id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail(bs.common.genericError);
  return done(t.saved);
}

/** Označi kao vraćeno (danas) ili ponovo otvori. */
export async function settleDebt(id: string, settled: boolean): Promise<ActionResult> {
  if (!isId(id)) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase
    .from("debts")
    .update({ settled_on: settled ? todayISO() : null })
    .eq("id", id)
    .select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail(bs.common.genericError);
  return done(settled ? t.settledDone : t.reopened);
}

export async function deleteDebt(id: string): Promise<ActionResult> {
  if (!isId(id)) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("debts").delete().eq("id", id);
  if (error) return dbError(error);
  return done(t.deleted);
}
