"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { money } from "@/lib/utils/format";

interface Item {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
  dataKey?: string | number;
  payload?: { fill?: string };
}

/** Tooltip u stilu aplikacije (radi i u tamnoj temi). */
export function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Item[]; label?: string | number }) {
  const { currency } = useI18n();
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[160px] rounded-[12px] border border-border bg-surface px-3 py-2.5 text-[13px] shadow-popover">
      {label !== undefined && label !== "" && <p className="mb-1.5 font-semibold text-ink">{label}</p>}
      {payload.map((p) => (
        <p key={String(p.dataKey ?? p.name)} className="flex items-center justify-between gap-4 text-ink-2">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />
            {p.name}
          </span>
          <span className="font-semibold text-ink tnum">{money(Number(p.value ?? 0), currency)}</span>
        </p>
      ))}
    </div>
  );
}
