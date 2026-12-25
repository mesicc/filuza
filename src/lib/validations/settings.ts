import { z } from "zod";

export const profileSchema = z.object({
  full_name: z.string().trim().max(120),
});

export const preferencesSchema = z.object({
  currency: z.enum(["BAM", "EUR", "RSD", "HRK"]),
  locale: z.enum(["bs", "en"]),
  theme: z.enum(["light", "dark", "system"]),
});

export type PreferencesInput = z.input<typeof preferencesSchema>;
