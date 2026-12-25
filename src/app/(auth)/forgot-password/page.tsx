import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/ForgotForm";
import { bs } from "@/lib/i18n/dictionaries/bs";

export const metadata: Metadata = { title: "Zaboravljena lozinka" };

export default function ForgotPasswordPage() {
  const t = bs.auth;
  return (
    <AuthShell
      title={t.forgotTitle}
      subtitle={t.forgotSubtitle}
      footer={
        <Link href="/login" className="font-semibold text-accent hover:underline">
          ← {t.backToLogin}
        </Link>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
