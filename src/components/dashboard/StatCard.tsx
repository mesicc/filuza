import type { ReactNode } from "react";
import { Card } from "@/components/ui/primitives";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { pctS } from "@/lib/utils/format";

interface Props {
  label: string;
  value: string;
  icon: string;
  tone?: "income" | "expense" | "neutral" | "brand";
  hint?: ReactNode;
  /** Promjena u % prema prethodnom periodu. `goodWhen` određuje boju. */
  delta?: number | null;
  goodWhen?: "up" | "down";
  /** Dugme pored ikone (npr. olovka za uređivanje). */
  action?: ReactNode;
}

const TONE = {
  income: "bg-income-soft text-income-text",
  expense: "bg-expense-soft text-expense-text",
  neutral: "bg-soft text-accent",
  brand: "bg-soft text-accent",
};

export function StatCard({ label, value, icon, tone = "neutral", hint, delta, goodWhen = "up", action }: Props) {
  const good = delta == null ? null : goodWhen === "up" ? delta >= 0 : delta <= 0;
  return (
    <Card className="flex min-w-0 flex-col gap-2 p-4! tb:gap-3 tb:p-5!">
      <div className="flex items-start justify-between gap-2 tb:items-center tb:gap-3">
        <p className="min-w-0 text-[12.5px] leading-[18px] font-medium text-ink-2 tb:text-[13.5px]">{label}</p>
        <div className="-mt-1 -mr-1 flex shrink-0 items-center gap-0.5 tb:m-0 tb:gap-1">
          {action}
          <span className={cn("grid size-8 place-items-center rounded-[10px] tb:size-9", TONE[tone])}>
            <Icon name={icon} size={16} />
          </span>
        </div>
      </div>
      <p
        className={cn(
          "amount truncate text-[19px] leading-7 tb:text-[26px] tb:leading-8",
          tone === "income" ? "text-income-text" : tone === "expense" ? "text-expense-text" : "text-ink",
        )}
      >
        {value}
      </p>
      <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-4 text-ink-2 tb:text-[12.5px]">
        {delta != null && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tnum",
              good ? "bg-income-soft text-income-strong" : "bg-expense-soft text-expense-strong",
            )}
          >
            <Icon name={delta >= 0 ? "arrow-up" : "arrow-down"} size={12} strokeWidth={2.4} />
            {pctS(Math.abs(delta))}
          </span>
        )}
        {hint}
      </div>
    </Card>
  );
}
