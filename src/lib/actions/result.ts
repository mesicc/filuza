import type { ZodError } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { fieldErrors } from "@/lib/validations/common";

/** Rezultat Server Action-a: uvijek serijalizabilan, bez bacanja grešaka prema klijentu. */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const ok = <T,>(data?: T, message?: string): ActionResult<T> => ({ ok: true, data, message });

export const fail = (error: string, fe?: Record<string, string>): ActionResult<never> => ({
  ok: false,
  error,
  fieldErrors: fe,
});

export const invalid = (e: ZodError): ActionResult<never> => fail(bs.common.genericError, fieldErrors(e));

/** Poruka za grešku iz baze (kodovi iz migracija + poznata ograničenja). */
export function dbError(error: { code?: string; message?: string } | null | undefined): ActionResult<never> {
  const msg = error?.message ?? "";
  if (error?.code === "23505" && msg.includes("categories_user_type_name_key")) {
    return fail(bs.validation.duplicateName, { name: bs.validation.duplicateName });
  }
  if (error?.code === "23503") return fail(bs.validation.categoryRequired, { category_id: bs.validation.categoryRequired });
  if (error?.code === "23514") return fail(bs.validation.amountInvalid);
  if (msg.includes("already_has_data")) return fail(bs.settings.demoHasData);
  if (msg.includes("category_in_use")) return fail(bs.categories.deleteUsed);
  if (msg.includes("type_mismatch") || msg.includes("invalid_target")) return fail(bs.validation.categoryRequired);
  if (error) console.error("[filuza] db error", error);
  return fail(bs.common.genericError);
}
