import { z } from "zod";
import { amountSchema, dateSchema, noteSchema, titleSchema, txTypeSchema, uuidSchema } from "./common";

export const transactionSchema = z.object({
  type: txTypeSchema,
  title: titleSchema,
  amount: amountSchema,
  category_id: uuidSchema,
  occurred_on: dateSchema,
  note: noteSchema,
});

export type TransactionInput = z.input<typeof transactionSchema>;
export type TransactionValues = z.output<typeof transactionSchema>;
