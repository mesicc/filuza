import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, Notice } from "@/components/auth/AuthShell";
import { NewPasswordForm } from "@/components/auth/NewPasswordForm";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Nova lozinka" };
export const dynamic = "force-dynamic";

/** Dolazi se preko linka iz emaila (/auth/confirm uspostavi sesiju za oporavak). */
export default async function ResetPasswordPage() {
  const t = bs.auth;
  const user = await getUser();
  return (
    <AuthShell
      title={t.resetTitle}
      subtitle={user ? t.resetSubtitle : undefined}
      footer={
        <Link href="/login" className="font-semibold text-accent hover:underline">
          ← {t.backToLogin}
        </Link>
      }
    >
      {user ? (
        <NewPasswordForm redirectTo="/dashboard" />
      ) : (
        <>
          <Notice tone="error">{t.linkInvalid}</Notice>
          <Link href="/forgot-password" className="text-[14.5px] font-semibold text-accent hover:underline">
            {t.sendLink} →
          </Link>
        </>
      )}
    </AuthShell>
  );
}
