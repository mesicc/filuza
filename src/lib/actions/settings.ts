"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { THEME_COOKIE } from "@/lib/theme";
import { preferencesSchema, profileSchema, type PreferencesInput } from "@/lib/validations/settings";
import { authed } from "./guard";
import { dbError, fail, invalid, ok, type ActionResult } from "./result";

export async function updateProfile(input: { full_name: string }): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("profiles").update(parsed.data).eq("id", ctx.userId);
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok(undefined, bs.settings.saved);
}

export async function updatePreferences(input: PreferencesInput): Promise<ActionResult> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.from("user_settings").update(parsed.data).eq("user_id", ctx.userId);
  if (error) return dbError(error);
  // Tema i u kolačiću – da prva iscrtana stranica već ima pravi izgled (bez bljeska).
  (await cookies()).set(THEME_COOKIE, parsed.data.theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
  return ok(undefined, bs.settings.saved);
}

export async function seedDemoData(): Promise<ActionResult<{ count: number }>> {
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { data, error } = await ctx.supabase.rpc("seed_demo_data");
  if (error) return dbError(error);
  revalidatePath("/", "layout");
  return ok({ count: data ?? 0 });
}
