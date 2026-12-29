import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { amountSchema, dateSchema, noteSchema } from "./common";

const v = bs.validation;

export const debtKindSchema = z.enum(["receivable", "payable"]);

/** Potraživanje (meni duguju) ili dugovanje (ja dugujem). */
export const debtSchema = z
  .object({
    kind: debtKindSchema,
    person: z.string().trim().min(1, v.personRequired).max(80, v.titleTooLong),
    amount: amountSchema,
    incurred_on: dateSchema,
    /** Prazno → nema roka. */
    due_on: z
      .string()
      .optional()
      .nullable()
      .transform((s) => (s ? s : null))
      .pipe(dateSchema.nullable()),
    note: noteSchema,
  })
  .refine((d) => !d.due_on || d.due_on >= d.incurred_on, { message: v.dueBeforeStart, path: ["due_on"] });

export type DebtInput = z.input<typeof debtSchema>;
