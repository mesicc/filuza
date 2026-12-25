import Link from "next/link";
import type { ReactNode } from "react";
import { Coin, Logo } from "@/components/Logo";
import { bs } from "@/lib/i18n/dictionaries/bs";
import { Icon } from "@/lib/icons";

/** Okvir stranica za prijavu: lijevo brend (desktop), desno forma. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const t = bs.auth;
  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden border-r border-border bg-soft/60 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Link href="/" aria-label="Filuza – početna">
          <Logo size={36} textSize={24} />
        </Link>
        <div className="mx-auto grid place-items-center py-10">
          <div className="grid size-[260px] place-items-center rounded-full border border-dashed border-soft-2">
            <div className="grid size-[190px] place-items-center rounded-full bg-surface shadow-card">
              <Coin size={120} shine />
            </div>
          </div>
        </div>
        <div className="max-w-[420px]">
          <p className="font-display text-[30px] leading-[1.15] font-bold tracking-[-0.02em] text-heading">{t.sideTitle}</p>
          <p className="mt-3 text-[15px] leading-6 text-ink-2">{t.sideText}</p>
        </div>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="lg:invisible" aria-label="Filuza – početna">
            <Logo size={32} textSize={22} />
          </Link>
          <Link href="/" className="flex items-center gap-1.5 text-[14px] font-semibold text-heading hover:text-accent">
            <Icon name="arrow-left" size={16} />
            Početna
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-[28px] leading-[1.15] font-bold tracking-[-0.022em] text-heading">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] leading-6 text-ink-2">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 text-center text-[14.5px] text-ink-2">{footer}</div>}
        </div>
        <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-ink-2">
          <Icon name="shield-check" size={14} />
          {t.secure}
        </p>
      </main>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "ok"; children: ReactNode }) {
  const cls =
    tone === "error"
      ? "bg-expense-soft text-expense-strong"
      : tone === "ok"
        ? "bg-income-soft text-income-strong"
        : "bg-soft text-heading";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`mb-5 flex items-start gap-2 rounded-control px-3.5 py-3 text-[14px] leading-5 font-medium ${cls}`}>
      <Icon name={tone === "error" ? "circle-alert" : tone === "ok" ? "circle-check" : "info"} size={18} className="mt-px shrink-0" />
      <span>{children}</span>
    </p>
  );
}
