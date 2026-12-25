"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { todayISO } from "@/lib/utils/dates";
import { recurringSchema, type RecurringInput } from "@/lib/validations/recurring";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

const t = bs.recurring;
const idSchema = z.uuid();

export async function createRecurring(input: RecurringInput): Promise<ActionResult> {
  const parsed = recurringSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  // next_run računa okidač u bazi; šalje se samo zbog NOT NULL i biva pregažen.
  const { error } = await ctx.supabase
    .from("recurring_transactions")
    .insert({ ...parsed.data, next_run: parsed.data.start_date });
  if (error) return dbError(error);
  await ctx.supabase.rpc("process_due_recurring", { p_today: todayISO() });
  revalidatePath("/", "layout");
  return ok(undefined, t.saved);
}

export async function updateRecurring(id: string, input: RecurringInput): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail(bs.common.genericError);
  const parsed = recurringSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.from("recurring_transactions").update(parsed.data).eq("id", id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail(bs.common.genericError);
  await ctx.supabase.rpc("process_due_recurring", { p_today: todayISO() });
  revalidatePath("/", "layout");
  return ok(undefined, t.saved);
}

export async function setRecurringActive(id: string, active: boolean): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("recurring_transactions").update({ is_active: active }).eq("id", id);
  if (error) return dbError(error);
  if (active) await ctx.supabase.rpc("process_due_recurring", { p_today: todayISO() });
  revalidatePath("/", "layout");
  return ok(undefined, t.saved);
}

export async function deleteRecurring(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("recurring_transactions").delete().eq("id", id);
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, t.deleted);
}

/** Ručno evidentiranje dospjelih (isto se radi automatski pri otvaranju aplikacije). */
export async function processRecurringNow(): Promise<ActionResult<{ created: number }>> {
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.rpc("process_due_recurring", { p_today: todayISO() });
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok({ created: data ?? 0 });
}
