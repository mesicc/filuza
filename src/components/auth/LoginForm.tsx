"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { PasswordField } from "@/components/ui/PasswordField";
import { loginAction } from "@/lib/actions/auth";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { fieldErrors } from "@/lib/validations/common";
import { loginSchema } from "@/lib/validations/auth";
import { Notice } from "./AuthShell";

export function LoginForm({ next }: { next?: string }) {
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = await loginAction({ email, password, next });
      if (res && !res.ok) {
        setError(res.error);
        if (res.fieldErrors) setErrors(res.fieldErrors);
      }
    });
  }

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
      <PasswordField
        label={t.auth.password}
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
        fieldSize="lg"
        labelRight={
          <Link href="/forgot-password" className="text-[13px] font-semibold text-accent hover:underline">
            {t.auth.forgotLink}
          </Link>
        }
      />
      <Button type="submit" size="lg" block busy={pending} busyText={t.auth.loggingIn} className="mt-2">
        {t.auth.login}
      </Button>
    </form>
  );
}
