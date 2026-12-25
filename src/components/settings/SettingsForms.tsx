"use client";

import { useState, useTransition } from "react";
import type { FormEvent, ReactNode } from "react";
import { NewPasswordForm } from "@/components/auth/NewPasswordForm";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { Button } from "@/components/ui/Button";
import { Select, TextField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { Card } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { changeEmailAction } from "@/lib/actions/auth";
import { seedDemoData, updatePreferences, updateProfile } from "@/lib/actions/settings";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { applyTheme } from "@/lib/theme";
import { CURRENCIES } from "@/lib/utils/format";
import type { CurrencyCode, Locale, ThemeMode } from "@/types/database";

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <Card className="grid gap-5 lg:grid-cols-[260px_1fr] lg:gap-10">
      <div>
        <h2 className="font-display text-[17px] font-bold text-heading">{title}</h2>
        {text && <p className="mt-1 text-[13.5px] leading-5 text-ink-2">{text}</p>}
      </div>
      <div className="min-w-0 max-w-[520px]">{children}</div>
    </Card>
  );
}

export function SettingsForms({
  fullName,
  email,
  currency,
  locale,
  theme,
  hasData,
}: {
  fullName: string;
  email: string;
  currency: CurrencyCode;
  locale: Locale;
  theme: ThemeMode;
  hasData: boolean;
}) {
  const t = useT();
  const toast = useToast();
  const [name, setName] = useState(fullName);
  const [newEmail, setNewEmail] = useState(email);
  const [emailError, setEmailError] = useState("");
  const [prefs, setPrefs] = useState({ currency, locale, theme });
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const run = (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    start(async () => {
      await fn();
      setBusy(null);
    });
  };

  function saveProfile(e: FormEvent) {
    e.preventDefault();
    run("profile", async () => {
      const res = await updateProfile({ full_name: name });
      toast(res.ok ? (res.message ?? t.settings.saved) : res.error, res.ok ? "ok" : "error");
    });
  }

  function saveEmail(e: FormEvent) {
    e.preventDefault();
    setEmailError("");
    if (newEmail.trim().toLowerCase() === email.toLowerCase()) return;
    run("email", async () => {
      const res = await changeEmailAction({ email: newEmail });
      if (!res.ok) {
        setEmailError(res.fieldErrors?.email ?? res.error);
        return;
      }
      toast(t.settings.emailChangeSent);
    });
  }

  function savePrefs(next: typeof prefs) {
    const previous = prefs;
    setPrefs(next);
    if (next.theme !== previous.theme) applyTheme(next.theme);
    run("prefs", async () => {
      const res = await updatePreferences(next);
      if (!res.ok) {
        setPrefs(previous);
        applyTheme(previous.theme);
        toast(res.error, "error");
        return;
      }
      toast(t.settings.saved);
    });
  }

  return (
    <div className="grid gap-5">
      <Section title={t.settings.profile} text={t.settings.profileText}>
        <form onSubmit={saveProfile} className="grid gap-4">
          <TextField label={t.auth.fullName} autoComplete="name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <div>
            <Button type="submit" busy={busy === "profile"} busyText={t.common.saving} disabled={name.trim() === fullName.trim()}>
              {t.common.save}
            </Button>
          </div>
        </form>
        <form onSubmit={saveEmail} className="mt-6 grid gap-4 border-t border-divider pt-6" noValidate>
          <TextField
            label={t.auth.email}
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            error={emailError || undefined}
            below={<p className="mt-1.5 text-[12.5px] text-ink-2">{t.settings.emailText}</p>}
            icon={<Icon name="mail" size={18} />}
          />
          <div>
            <Button type="submit" variant="secondary" busy={busy === "email"} disabled={newEmail.trim().toLowerCase() === email.toLowerCase()}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Section>

      <Section title={t.settings.preferences}>
        <div className="grid gap-5" aria-busy={busy === "prefs"}>
          <div>
            <Select
              label={t.settings.currency}
              value={prefs.currency}
              onChange={(e) => savePrefs({ ...prefs, currency: e.target.value as CurrencyCode })}
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                <option key={c} value={c}>
                  {CURRENCIES[c].label}
                </option>
              ))}
            </Select>
            <p className="mt-1.5 text-[12.5px] text-ink-2">{t.settings.currencyHint}</p>
          </div>
          <div>
            <Select label={t.settings.language} value={prefs.locale} onChange={(e) => savePrefs({ ...prefs, locale: e.target.value as Locale })}>
              <option value="bs">Bosanski / Hrvatski / Srpski</option>
              <option value="en" disabled>
                English
              </option>
            </Select>
            <p className="mt-1.5 text-[12.5px] text-ink-2">{t.settings.languageSoon}</p>
          </div>
          <p className="-mb-3 text-[13.5px] font-semibold text-ink">{t.settings.theme}</p>
          <Segmented
            label={t.settings.theme}
            value={prefs.theme}
            onChange={(v) => savePrefs({ ...prefs, theme: v })}
            options={[
              { value: "light", label: t.settings.light },
              { value: "dark", label: t.settings.dark },
              { value: "system", label: t.settings.system },
            ]}
          />
        </div>
      </Section>

      <Section title={t.settings.security} text={t.settings.changePassword}>
        <NewPasswordForm submitLabel={t.settings.changePassword} />
      </Section>

      {!hasData && (
        <Section title={t.settings.demo} text={t.settings.demoText}>
          <Button
            variant="secondary"
            busy={busy === "demo"}
            onClick={() =>
              run("demo", async () => {
                const res = await seedDemoData();
                toast(res.ok ? `${t.settings.demoLoaded} ${res.data?.count ?? 0}` : res.error, res.ok ? "ok" : "error");
              })
            }
          >
            <Icon name="sparkles" size={16} />
            {t.settings.demoButton}
          </Button>
        </Section>
      )}

      <Section title={t.settings.account} text={t.settings.logoutText}>
        <div className="max-w-[240px]">
          <LogoutButton />
        </div>
      </Section>
    </div>
  );
}
