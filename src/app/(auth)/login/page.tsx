import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, Notice } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Prijava" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const t = bs.auth;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return (
    <AuthShell
      title={t.loginTitle}
      subtitle={t.loginSubtitle}
      footer={
        <>
          {t.noAccount}{" "}
          <Link href="/register" className="font-semibold text-accent hover:underline">
            {t.toRegister}
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured() && (
        <Notice tone="error">
          {bs.common.notConfigured} Upiši <code>NEXT_PUBLIC_SUPABASE_URL</code> i <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> u{" "}
          <code>.env.local</code> (vidi README).
        </Notice>
      )}
      {sp.loggedOut && <Notice tone="ok">{t.loggedOut}</Notice>}
      {sp.error === "link" && <Notice tone="error">{t.linkInvalid}</Notice>}
      {sp.confirmed && <Notice tone="ok">Email je potvrđen. Prijavi se.</Notice>}
      <LoginForm next={next} />
    </AuthShell>
  );
}
