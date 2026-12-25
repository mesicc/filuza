"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox, TextField } from "@/components/ui/Field";
import { PasswordField } from "@/components/ui/PasswordField";
import { StrengthMeter } from "@/components/ui/StrengthMeter";
import { registerAction } from "@/lib/actions/auth";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { fieldErrors } from "@/lib/validations/common";
import { registerSchema } from "@/lib/validations/auth";
import { Notice } from "./AuthShell";

export function RegisterForm() {
  const t = useT();
  const [v, setV] = useState({ full_name: "", email: "", password: "", confirm: "", terms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (val: string | boolean) => setV((s) => ({ ...s, [k]: val }));

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = registerSchema.safeParse(v);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = await registerAction(v);
      if (!res) return;
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setErrors(res.fieldErrors);
        return;
      }
      setSentTo(parsed.data.email);
    });
  }

  if (sentTo) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-soft text-accent">
          <Icon name="mail-check" size={26} />
        </span>
        <h2 className="mt-4 font-display text-[20px] font-bold text-heading">{t.auth.checkEmailTitle}</h2>
        <p className="mt-2 text-[14.5px] leading-[22px] text-ink-2">
          <strong className="text-ink">{sentTo}</strong>
          <br />
          {t.auth.checkEmailRegister}
        </p>
        <Link href="/login" className="mt-5 inline-block text-[14.5px] font-semibold text-accent hover:underline">
          {t.auth.backToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {error && <Notice tone="error">{error}</Notice>}
      <TextField
        label={t.auth.fullName}
        autoComplete="name"
        value={v.full_name}
        onChange={(e) => set("full_name")(e.target.value)}
        error={errors.full_name}
        icon={<Icon name="user" size={18} />}
        autoFocus
      />
      <TextField
        label={t.auth.email}
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="ime@primjer.ba"
        value={v.email}
        onChange={(e) => set("email")(e.target.value)}
        error={errors.email}
        icon={<Icon name="mail" size={18} />}
      />
      <PasswordField
        label={t.auth.password}
        autoComplete="new-password"
        value={v.password}
        onChange={(e) => set("password")(e.target.value)}
        error={errors.password}
        below={<StrengthMeter password={v.password} />}
      />
      <PasswordField
        label={t.auth.confirmPassword}
        autoComplete="new-password"
        value={v.confirm}
        onChange={(e) => set("confirm")(e.target.value)}
        error={errors.confirm}
      />
      <Checkbox checked={v.terms} onChange={(e) => set("terms")(e.target.checked)} error={errors.terms}>
        Prihvatam{" "}
        <Link href="/uslovi" target="_blank" className="font-semibold text-accent underline">
          uslove korištenja
        </Link>{" "}
        i{" "}
        <Link href="/privatnost" target="_blank" className="font-semibold text-accent underline">
          politiku privatnosti
        </Link>
      </Checkbox>
      <Button type="submit" size="lg" block busy={pending} busyText={t.auth.registering} className="mt-2">
        {t.auth.register}
      </Button>
    </form>
  );
}
