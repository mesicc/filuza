"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { transactionSchema, type TransactionInput } from "@/lib/validations/transaction";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

const t = bs.transactions;
const idSchema = z.uuid();

export async function createTransaction(input: TransactionInput): Promise<ActionResult<{ id: string }>> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  // user_id postavlja baza (default auth.uid()); RLS i složeni FK sprječavaju tuđu kategoriju.
  const { data, error } = await ctx.supabase.from("transactions").insert(parsed.data).select("id").single();
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok({ id: data.id }, t.saved);
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail(bs.common.genericError);
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.from("transactions").update(parsed.data).eq("id", id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail(bs.common.genericError);
  revalidatePath("/", "layout");
  return ok(undefined, t.updated);
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.from("transactions").delete().eq("id", id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail(bs.common.genericError);
  revalidatePath("/", "layout");
  return ok(undefined, t.deleted);
}
