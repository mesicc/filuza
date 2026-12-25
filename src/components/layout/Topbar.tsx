"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useTxModal } from "@/components/transactions/TxModalProvider";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { Avatar } from "./Avatar";
import { LogoutButton } from "./LogoutButton";
import { NAV, isActive } from "./nav";

/** Gornja traka (tablet/desktop): naziv ekrana, brzo dodavanje i korisnički meni. */
export function Topbar({ name, email }: { name: string; email: string }) {
  const pathname = usePathname();
  const t = useT();
  const { open } = useTxModal();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = NAV.find((n) => isActive(pathname, n.href));

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <header className="sticky top-0 z-30 hidden h-16 items-center gap-3 border-b border-border bg-bg/85 px-6 fz-blur tb:flex dk:px-10">
      <p className="mr-auto truncate text-[14px] font-medium text-ink-2">{current ? current.label(t) : ""}</p>
      <Button size="sm" onClick={() => open()} className="h-9">
        <Icon name="plus" size={17} />
        {t.nav.quickAdd}
      </Button>
      <div ref={ref} className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
          className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition-colors hover:bg-soft/70"
        >
          <Avatar name={name} email={email} size={34} />
          <Icon name="chevron-down" size={16} className="text-ink-2" />
          <span className="sr-only">{t.nav.profile}</span>
        </button>
        {menu && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-64 rounded-[14px] border border-border bg-surface p-1.5 shadow-popover animate-fz-fade"
          >
            <div className="border-b border-divider px-3 pt-2 pb-3">
              <p className="truncate text-[14px] font-semibold text-ink">{name || email}</p>
              <p className="truncate text-[12.5px] text-ink-2">{email}</p>
            </div>
            <Link
              role="menuitem"
              href="/settings"
              className="mt-1 flex h-10 items-center gap-3 rounded-control px-3 text-[14.5px] font-medium text-ink hover:bg-soft/70"
            >
              <Icon name="settings" size={18} className="text-ink-2" />
              {t.nav.settings}
            </Link>
            <LogoutButton className="h-10 text-[14.5px]" />
          </div>
        )}
      </div>
    </header>
  );
}
