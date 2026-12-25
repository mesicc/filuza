import { z } from "zod";
import { amountSchema } from "./common";

/** `category_id: null` = ukupni mjesečni budžet. */
export const budgetSchema = z.object({
  category_id: z.uuid().nullable(),
  amount: amountSchema,
});

export type BudgetInput = z.input<typeof budgetSchema>;
