"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { IconButton } from "@/components/ui/Button";
import { Icon } from "@/lib/icons";
import { MONTHS, shiftMonth } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";

/** Odabir mjeseca i godine; vrijednost je u URL-u (`?month=2026-12`), pa se može podijeliti linkom. */
export function MonthPicker({ value, minYear, maxMonth }: { value: string; minYear: number; maxMonth: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [y, m] = value.split("-").map(Number);
  const maxYear = Number(maxMonth.slice(0, 4));

  function go(next: string) {
    const clamped = next > maxMonth ? maxMonth : next;
    const sp = new URLSearchParams(params.toString());
    sp.set("month", clamped);
    start(() => router.push(`${pathname}?${sp.toString()}`, { scroll: false }));
  }

  const years: number[] = [];
  for (let i = maxYear; i >= minYear; i--) years.push(i);
  const pad = (n: number) => String(n).padStart(2, "0");
  const selectCls =
    "h-10 appearance-none rounded-control border border-border bg-surface pr-8 pl-3 text-[14px] font-semibold text-ink hover:border-field-line focus-visible:border-accent";

  return (
    <div className={cn("flex items-center gap-1.5 transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      <IconButton label="Prethodni mjesec" bordered size={40} onClick={() => go(shiftMonth(value, -1))}>
        <Icon name="chevron-left" size={18} />
      </IconButton>
      <div className="relative">
        <label htmlFor="mp-month" className="sr-only">
          Mjesec
        </label>
        <select id="mp-month" className={selectCls} value={m} onChange={(e) => go(`${y}-${pad(Number(e.target.value))}`)}>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1} disabled={`${y}-${pad(i + 1)}` > maxMonth}>
              {name}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={15} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-2" />
      </div>
      <div className="relative">
        <label htmlFor="mp-year" className="sr-only">
          Godina
        </label>
        <select id="mp-year" className={selectCls} value={y} onChange={(e) => go(`${e.target.value}-${pad(m)}`)}>
          {years.map((yy) => (
            <option key={yy} value={yy}>
              {yy}
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={15} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-2" />
      </div>
      <IconButton
        label="Sljedeći mjesec"
        bordered
        size={40}
        disabled={value >= maxMonth}
        onClick={() => go(shiftMonth(value, 1))}
      >
        <Icon name="chevron-right" size={18} />
      </IconButton>
    </div>
  );
}
