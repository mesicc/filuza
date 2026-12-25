import { z } from "zod";
import { bs } from "@/lib/i18n/dictionaries/bs";

const v = bs.validation;

const email = z.string().trim().toLowerCase().pipe(z.email(v.emailInvalid));
const newPassword = z.string().min(8, v.passwordMin).max(72, v.passwordMin);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, v.passwordRequired),
});

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(1, v.nameRequired).max(120),
    email,
    password: newPassword,
    confirm: z.string(),
    terms: z.literal(true, { error: v.termsRequired }),
  })
  .refine((d) => d.password === d.confirm, { message: v.passwordMismatch, path: ["confirm"] });

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { message: v.passwordMismatch, path: ["confirm"] });

export const emailSchema = z.object({ email });
