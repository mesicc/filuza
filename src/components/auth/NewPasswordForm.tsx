"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { StrengthMeter } from "@/components/ui/StrengthMeter";
import { useToast } from "@/components/ui/Toast";
import { updatePasswordAction } from "@/lib/actions/auth";
import { useT } from "@/lib/i18n/I18nProvider";
import { fieldErrors } from "@/lib/validations/common";
import { resetSchema } from "@/lib/validations/auth";
import { Notice } from "./AuthShell";

/** Postavljanje nove lozinke (nakon linka iz emaila ili u Postavkama). */
export function NewPasswordForm({ redirectTo, submitLabel }: { redirectTo?: string; submitLabel?: string }) {
  const t = useT();
  const toast = useToast();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = resetSchema.safeParse({ password, confirm });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = await updatePasswordAction({ password, confirm });
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setErrors(res.fieldErrors);
        return;
      }
      toast(res.message ?? t.auth.passwordUpdated);
      setPassword("");
      setConfirm("");
      if (redirectTo) router.replace(redirectTo);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {error && <Notice tone="error">{error}</Notice>}
      <PasswordField
        label={t.auth.newPassword}
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
        below={<StrengthMeter password={password} />}
      />
      <PasswordField
        label={t.auth.confirmPassword}
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={errors.confirm}
      />
      <div>
        <Button type="submit" busy={pending} busyText={t.common.saving}>
          {submitLabel ?? t.auth.setPassword}
        </Button>
      </div>
    </form>
  );
}
