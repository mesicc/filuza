import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { parseAmount } from "@/lib/utils/format";
import { MAX_AMOUNT, dateSchema } from "./common";

const v = bs.validation;

/** Iznos stanja: može biti i nula ili minus (npr. dozvoljeni minus na računu). */
export const signedAmountSchema = z.union([z.string(), z.number()]).transform((input, ctx) => {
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
  if (Math.abs(n) > MAX_AMOUNT) {
    ctx.addIssue({ code: "custom", message: v.amountTooLarge });
    return z.NEVER;
  }
  return Math.round(n * 100) / 100;
});

/** Ručno stanje: koliko korisnik stvarno ima na kraju dana `on`. */
export const balanceSchema = z.object({
  amount: signedAmountSchema,
  on: dateSchema,
});

export type BalanceInput = z.input<typeof balanceSchema>;
