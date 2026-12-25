import Link from "next/link";
import { ProgressBar } from "@/components/ui/primitives";
import type { BudgetProgress } from "@/lib/data/budgets";
import type { Dictionary } from "@/lib/i18n";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { money } from "@/lib/utils/format";
import type { CurrencyCode } from "@/types/database";

export const LEVEL_COLOR = {
  ok: "var(--color-income)",
  warn: "#E6AA4E",
  over: "var(--color-expense)",
} as const;

/** Traka budžeta s iznosima i upozorenjem (80% / prekoračenje). */
export function BudgetBar({
  p,
  label,
  t,
  currency,
  size = "md",
}: {
  p: BudgetProgress;
  label: string;
  t: Dictionary;
  currency: CurrencyCode;
  size?: "md" | "lg";
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className={cn("truncate font-semibold text-ink", size === "lg" ? "text-[15px]" : "text-[14px]")}>{label}</p>
        <p className="shrink-0 text-[13px] text-ink-2 tnum">
          <span className="font-semibold text-ink">{money(p.spent, currency)}</span> / {money(p.limit, currency)}
        </p>
      </div>
      <ProgressBar className="mt-2" value={p.pct} label={`${label}: ${Math.round(p.pct)}%`} color={LEVEL_COLOR[p.level]} height={size === "lg" ? 10 : 8} />
      <div className="mt-1.5 flex items-center justify-between gap-3 text-[12.5px]">
        <span
          className={cn(
            "flex items-center gap-1 font-medium",
            p.level === "over" ? "text-expense-text" : p.level === "warn" ? "text-warn" : "text-ink-2",
          )}
        >
          {p.level !== "ok" && <Icon name="triangle-alert" size={13} />}
          {p.level === "over" ? t.budgets.warnOver : p.level === "warn" ? t.budgets.warn80 : `${Math.round(p.pct)}% ${t.budgets.used}`}
        </span>
        <span className="text-ink-2 tnum">
          {p.remaining >= 0 ? `${t.budgets.remaining}: ` : `${t.budgets.over}: `}
          <span className={cn("font-semibold", p.remaining >= 0 ? "text-ink" : "text-expense-text")}>
            {money(Math.abs(p.remaining), currency)}
          </span>
        </span>
      </div>
    </div>
  );
}

export function NoBudget({ t }: { t: Dictionary }) {
  return (
    <div className="rounded-control border border-dashed border-border px-4 py-5 text-center">
      <p className="text-[14px] text-ink-2">{t.dashboard.noBudget}</p>
      <Link href="/budgets" className="mt-1 inline-block text-[14px] font-semibold text-accent hover:underline">
        {t.dashboard.setBudget} →
      </Link>
    </div>
  );
}
