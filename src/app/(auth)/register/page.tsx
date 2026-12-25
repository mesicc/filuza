import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { bs } from "@/lib/i18n/dictionaries/bs";

export const metadata: Metadata = { title: "Registracija" };

export default function RegisterPage() {
  const t = bs.auth;
  return (
    <AuthShell
      title={t.registerTitle}
      subtitle={t.registerSubtitle}
      footer={
        <>
          {t.haveAccount}{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            {t.toLogin}
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
