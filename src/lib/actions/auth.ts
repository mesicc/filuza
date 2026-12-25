"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, forgotSchema, loginSchema, registerSchema, resetSchema } from "@/lib/validations/auth";
import { authed } from "./guard";
import { fail, invalid, ok, type ActionResult } from "./result";

const t = bs.auth;

/** Dozvoljava samo interne putanje (`/dashboard`), nikad `//evil.com` ili apsolutni URL. */
function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

/** Adresa aplikacije za linkove u emailu: NEXT_PUBLIC_SITE_URL ili origin trenutnog zahtjeva. */
async function origin(): Promise<string> {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

function authMessage(error: { code?: string; message?: string; status?: number }): string {
  const code = error.code ?? "";
  if (code === "invalid_credentials") return t.invalidCredentials;
  if (code === "email_not_confirmed") return t.emailNotConfirmed;
  if (code === "user_already_exists" || code === "email_exists") return t.userExists;
  if (code === "weak_password") return t.weakPassword;
  if (code.startsWith("over_") || error.status === 429) return t.rateLimited;
  console.error("[filuza] auth error", error);
  return bs.common.genericError;
}

function notConfigured(): ActionResult<never> {
  return fail(`${bs.common.notConfigured} Pogledaj README → „Supabase“.`);
}

export async function loginAction(input: { email: string; password: string; next?: string }): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return notConfigured();
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return fail(authMessage(error));
  redirect(safeNext(input.next));
}

export async function registerAction(input: {
  full_name: string;
  email: string;
  password: string;
  confirm: string;
  terms: boolean;
}): Promise<ActionResult<{ needsConfirmation: boolean }>> {
  if (!isSupabaseConfigured()) return notConfigured();
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/dashboard`,
    },
  });
  if (error) return fail(authMessage(error));
  // Supabase ne otkriva postoji li email (identities je prazan) – poruka ostaje ista.
  if (data.session) redirect("/dashboard");
  return ok({ needsConfirmation: true });
}

export async function forgotPasswordAction(input: { email: string }): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return notConfigured();
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await origin()}/auth/confirm?next=/reset-password`,
  });
  // Isti odgovor bez obzira postoji li račun (ne otkrivamo ko je registrovan).
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) return fail(t.rateLimited);
  if (error) console.error("[filuza] reset error", error);
  return ok();
}

/** Nova lozinka – nakon linka iz emaila ili iz Postavki (korisnik je prijavljen). */
export async function updatePasswordAction(input: { password: string; confirm: string }): Promise<ActionResult> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(t.linkInvalid);
  const { error } = await ctx.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return fail("Nova lozinka mora biti drugačija od stare.", { password: "Nova lozinka mora biti drugačija od stare." });
    return fail(authMessage(error));
  }
  return ok(undefined, t.passwordUpdated);
}

export async function changeEmailAction(input: { email: string }): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const ctx = await authed();
  if (!ctx) return fail(bs.common.genericError);
  const { error } = await ctx.supabase.auth.updateUser(
    { email: parsed.data.email },
    { emailRedirectTo: `${await origin()}/auth/confirm?next=/settings` },
  );
  if (error) return fail(authMessage(error));
  return ok(undefined, bs.settings.emailChangeSent);
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login?loggedOut=1");
}
