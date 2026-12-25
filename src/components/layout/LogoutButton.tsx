"use client";

import { useFormStatus } from "react-dom";
import { logoutAction } from "@/lib/actions/auth";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";

function Inner({ variant, className }: { variant: "icon" | "row"; className?: string }) {
  const { pending } = useFormStatus();
  const t = useT();
  if (variant === "icon") {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-label={t.nav.logout}
        title={t.nav.logout}
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-control text-ink-2 transition-colors hover:bg-expense-soft hover:text-expense-text disabled:opacity-50",
          className,
        )}
      >
        <Icon name="log-out" size={19} />
      </button>
    );
  }
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "flex h-11 w-full items-center gap-3 rounded-control px-3 text-left text-[15px] font-medium text-expense-text transition-colors hover:bg-expense-soft disabled:opacity-50",
        className,
      )}
    >
      <Icon name="log-out" size={19} />
      {t.nav.logout}
    </button>
  );
}

/** Odjava kao forma sa Server Action-om (radi i bez JavaScripta). */
export function LogoutButton({ variant = "row", className }: { variant?: "icon" | "row"; className?: string }) {
  return (
    <form action={logoutAction}>
      <Inner variant={variant} className={className} />
    </form>
  );
}
