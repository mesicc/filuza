import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { isIconKey } from "@/lib/icons";
import { txTypeSchema } from "./common";

const v = bs.validation;

export const categorySchema = z.object({
  name: z.string().trim().min(1, v.titleRequired).max(40, v.nameTooLong),
  type: txTypeSchema,
  icon: z.string().refine(isIconKey, v.iconInvalid),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, v.colorInvalid),
});

export type CategoryInput = z.input<typeof categorySchema>;

export const deleteCategorySchema = z.object({
  id: z.uuid(),
  target: z.uuid().nullable(),
});
