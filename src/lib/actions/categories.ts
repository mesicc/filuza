"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { categorySchema, deleteCategorySchema, type CategoryInput } from "@/lib/validations/category";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

const t = bs.categories;

export async function createCategory(input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.from("categories").insert(parsed.data).select("id").single();
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok({ id: data.id }, t.saved);
}

/** Tip kategorije se ne mijenja (transakcije su vezane za tip). */
export async function updateCategory(id: string, input: CategoryInput): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return fail(bs.common.genericError);
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { name, icon, color } = parsed.data;
  const { data, error } = await ctx.supabase.from("categories").update({ name, icon, color }).eq("id", id).select("id");
  if (error) return dbError(error);
  if (!data?.length) return fail(bs.common.genericError);
  revalidatePath("/", "layout");
  return ok(undefined, t.saved);
}

/** Brisanje uz premještanje transakcija u `target` (SQL funkcija `delete_category`). */
export async function deleteCategory(input: { id: string; target: string | null }): Promise<ActionResult> {
  const parsed = deleteCategorySchema.safeParse(input);
  if (!parsed.success) return fail(bs.common.genericError);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.rpc("delete_category", { p_id: parsed.data.id, p_target: parsed.data.target });
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, t.deleted);
}
