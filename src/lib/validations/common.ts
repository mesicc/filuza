import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { isValidISODate } from "@/lib/utils/dates";
import { parseAmount } from "@/lib/utils/format";

const v = bs.validation;

/** Najveći iznos koji stane u NUMERIC(12,2). */
export const MAX_AMOUNT = 9_999_999_999.99;

/**
 * Iznos: prima `25,50`, `1.250,00`, `25.5` ili broj. Mora biti > 0, najviše dvije decimale.
 * Vraća broj zaokružen na 2 decimale (u bazi je NUMERIC(12,2)).
 */
export const amountSchema = z.union([z.string(), z.number()]).transform((input, ctx) => {
  const raw = typeof input === "number" ? String(input) : input.trim();
  if (!raw) {
    ctx.addIssue({ code: "custom", message: v.amountRequired });
    return z.NEVER;
  }
  const n = typeof input === "number" ? input : parseAmount(raw);
  if (n === null || !Number.isFinite(n)) {
    ctx.addIssue({ code: "custom", message: v.amountInvalid });
    return z.NEVER;
  }
  if (Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) {
    ctx.addIssue({ code: "custom", message: v.amountDecimals });
    return z.NEVER;
  }
  if (n <= 0) {
    ctx.addIssue({ code: "custom", message: v.amountPositive });
    return z.NEVER;
  }
  if (n > MAX_AMOUNT) {
    ctx.addIssue({ code: "custom", message: v.amountTooLarge });
    return z.NEVER;
  }
  return Math.round(n * 100) / 100;
});

export const dateSchema = z
  .string({ error: v.dateInvalid })
  .refine((s) => isValidISODate(s) && s >= "1970-01-01" && s <= "2100-12-31", v.dateInvalid);

export const uuidSchema = z.uuid({ error: v.categoryRequired });

export const txTypeSchema = z.enum(["income", "expense"]);

export const titleSchema = z.string().trim().min(1, v.titleRequired).max(80, v.titleTooLong);

/** Prazna bilješka → null. */
export const noteSchema = z
  .string()
  .trim()
  .max(500, v.noteTooLong)
  .optional()
  .nullable()
  .transform((s) => (s ? s : null));

/** Prva poruka po polju: `{ amount: "Upiši iznos." }`. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
