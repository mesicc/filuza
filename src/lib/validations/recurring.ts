import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { amountSchema, dateSchema, noteSchema, titleSchema, txTypeSchema, uuidSchema } from "./common";

const v = bs.validation;

export const recurringSchema = z
  .object({
    type: txTypeSchema,
    title: titleSchema,
    amount: amountSchema,
    category_id: uuidSchema,
    note: noteSchema,
    day_of_month: z.coerce.number({ error: v.dayInvalid }).int(v.dayInvalid).min(1, v.dayInvalid).max(31, v.dayInvalid),
    start_date: dateSchema,
    end_date: z
      .string()
      .optional()
      .nullable()
      .transform((s) => (s ? s : null))
      .pipe(dateSchema.nullable()),
    is_active: z.boolean().default(true),
  })
  .refine((r) => !r.end_date || r.end_date >= r.start_date, { message: v.endBeforeStart, path: ["end_date"] });

export type RecurringInput = z.input<typeof recurringSchema>;
