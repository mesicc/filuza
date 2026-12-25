"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { forgotPasswordAction } from "@/lib/actions/auth";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { fieldErrors } from "@/lib/validations/common";
import { forgotSchema } from "@/lib/validations/auth";
import { Notice } from "./AuthShell";

export function ForgotForm() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = await forgotPasswordAction({ email });
      if (!res.ok) setError(res.error);
      else setSent(true);
    });
  }

  if (sent) return <Notice tone="ok">{t.auth.checkEmailReset}</Notice>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {error && <Notice tone="error">{error}</Notice>}
      <TextField
        label={t.auth.email}
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="ime@primjer.ba"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        icon={<Icon name="mail" size={18} />}
        fieldSize="lg"
        autoFocus
      />
      <Button type="submit" size="lg" block busy={pending} busyText={t.auth.sending} className="mt-2">
        {t.auth.sendLink}
      </Button>
    </form>
  );
}
