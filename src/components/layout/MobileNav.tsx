"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { useTxModal } from "@/components/transactions/TxModalProvider";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { Avatar } from "./Avatar";
import { LogoutButton } from "./LogoutButton";
import { NAV, isActive } from "./nav";

const BOTTOM = ["/dashboard", "/transactions", "/budgets"];

/** Mobitel: gornja traka + donja navigacija s velikim „+“ i listom „Više“. */
export function MobileNav({ name, email }: { name: string; email: string }) {
  const pathname = usePathname();
  const t = useT();
  const { open } = useTxModal();
  const [more, setMore] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useScrollLock(more);
  useEffect(() => setMore(false), [pathname]);
  useEffect(() => {
    if (!more) return;
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [more]);

  const item = (href: string) => NAV.find((n) => n.href === href)!;
  const moreItems = NAV.filter((n) => !BOTTOM.includes(n.href));
  const moreActive = moreItems.some((n) => isActive(pathname, n.href));

  const tab = (href: string) => {
    const n = item(href);
    const active = isActive(pathname, href) && !more;
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] leading-4",
          active ? "font-semibold text-heading" : "font-medium text-ink-2",
        )}
      >
        <span className={cn("grid h-7 w-11 place-items-center rounded-full transition-colors", active && "bg-soft text-accent")}>
          <Icon name={n.icon} size={20} />
        </span>
        <span className="max-w-full truncate px-1">{n.href === "/dashboard" ? "Početna" : n.label(t)}</span>
      </Link>
    );
  };

  return (
    <>
      <div className="sticky top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-2 border-b border-border bg-bg/90 pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] fz-blur tb:hidden">
        <Link href="/dashboard" className="mr-auto" aria-label="Filuza">
          <Logo size={30} textSize={21} />
        </Link>
        <Link href="/settings" aria-label={t.nav.settings} className="rounded-full p-0.5">
          <Avatar name={name} email={email} size={34} />
        </Link>
      </div>

      <nav
        aria-label={t.nav.mainNav}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] fz-blur tb:hidden"
      >
        {tab("/dashboard")}
        {tab("/transactions")}
        <div className="flex justify-center">
          <button
            type="button"
            aria-label={t.nav.quickAdd}
            onClick={() => open()}
            className="-mt-5 grid size-14 place-items-center rounded-full border-4 border-bg bg-primary text-white shadow-cta transition-transform active:scale-95"
          >
            <Icon name="plus" size={24} />
          </button>
        </div>
        {tab("/budgets")}
        <button
          type="button"
          aria-expanded={more}
          onClick={() => setMore((m) => !m)}
          className={cn(
            "flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] leading-4",
            more || moreActive ? "font-semibold text-heading" : "font-medium text-ink-2",
          )}
        >
          <span className={cn("grid h-7 w-11 place-items-center rounded-full", (more || moreActive) && "bg-soft text-accent")}>
            <Icon name="menu" size={20} />
          </span>
          {t.nav.more}
        </button>
      </nav>

      {more && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-overlay animate-fz-fade tb:hidden"
          onMouseDown={(e) => e.target === e.currentTarget && setMore(false)}
        >
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.more}
            className="w-full rounded-t-[24px] bg-surface px-3 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-modal animate-fz-pop"
          >
            <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-soft-2" />
            {moreItems.map((n) => {
              const active = isActive(pathname, n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-12 items-center gap-3.5 rounded-control px-3 text-[16px]",
                    active ? "bg-soft font-semibold text-heading" : "font-medium text-ink",
                  )}
                >
                  <Icon name={n.icon} size={20} className={active ? "text-accent" : "text-ink-2"} />
                  {n.label(t)}
                </Link>
              );
            })}
            <div className="mt-1.5 border-t border-divider pt-1.5">
              <LogoutButton className="h-12 text-[16px]" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
