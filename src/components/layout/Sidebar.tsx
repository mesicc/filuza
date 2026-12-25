"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coin, Logo } from "@/components/Logo";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { Avatar } from "./Avatar";
import { LogoutButton } from "./LogoutButton";
import { NAV, isActive } from "./nav";

/** Desktop/tablet navigacija: ikone na tabletu, ikone + nazivi na desktopu. */
export function Sidebar({ name, email }: { name: string; email: string }) {
  const pathname = usePathname();
  const t = useT();
  return (
    <aside className="sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col border-r border-border bg-surface px-3 py-5 tb:flex dk:w-[244px] dk:px-4">
      <Link href="/dashboard" className="flex justify-center rounded-control px-1 dk:justify-start dk:px-2" aria-label="Filuza – dashboard">
        <span className="hidden dk:block">
          <Logo size={34} textSize={23} />
        </span>
        <span className="dk:hidden">
          <Coin size={36} />
        </span>
      </Link>

      <nav aria-label={t.nav.mainNav} className="mt-8 flex flex-col gap-1">
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const label = item.label(t);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={label}
              className={cn(
                "group flex h-10 items-center justify-center gap-3 rounded-control px-3 text-[14.5px] transition-colors duration-150 dk:justify-start",
                active ? "bg-soft font-semibold text-heading" : "font-medium text-ink-2 hover:bg-soft/70 hover:text-heading",
              )}
            >
              <Icon name={item.icon} size={19} className={cn("shrink-0", active && "text-accent")} />
              <span className="sr-only truncate dk:not-sr-only">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      <div className="flex flex-col items-center gap-2 border-t border-divider pt-4 dk:flex-row dk:gap-1">
        <Link
          href="/settings"
          className="flex min-w-0 items-center gap-2.5 rounded-control p-1 transition-colors hover:bg-soft/70 dk:flex-1"
          title={t.nav.settings}
        >
          <Avatar name={name} email={email} size={36} />
          <span className="hidden min-w-0 dk:block">
            <span className="block truncate text-[13.5px] leading-5 font-semibold text-ink">{name || email}</span>
            <span className="block truncate text-[12px] leading-4 text-ink-2">{email}</span>
          </span>
        </Link>
        <LogoutButton variant="icon" />
      </div>
    </aside>
  );
}
