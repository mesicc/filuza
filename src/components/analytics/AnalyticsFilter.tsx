"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Select, TextField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { useT } from "@/lib/i18n/I18nProvider";
import { MONTHS } from "@/lib/utils/dates";
import { cn } from "@/lib/utils/cn";

export type RangeMode = "month" | "year" | "custom";

/** Filter perioda statistike (mjesec / godina / prilagođeni raspon), stanje je u URL-u. */
export function AnalyticsFilter({
  mode,
  month,
  year,
  from,
  to,
  years,
  maxMonth,
}: {
  mode: RangeMode;
  month: string;
  year: number;
  from: string;
  to: string;
  years: number[];
  maxMonth: string;
}) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [custom, setCustom] = useState({ from, to });
  const [error, setError] = useState("");
  const go = (q: Record<string, string>) => start(() => router.push(`${pathname}?${new URLSearchParams(q)}`, { scroll: false }));
  const [y, m] = month.split("-");

  return (
    <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-end", pending && "opacity-70")} aria-busy={pending}>
      <Segmented
        label="Period"
        value={mode}
        onChange={(v) => {
          if (v === "month") go({ mode: "month", month });
          else if (v === "year") go({ mode: "year", year: String(year) });
          else go({ mode: "custom", from: custom.from, to: custom.to });
        }}
        options={[
          { value: "month", label: "Mjesec" },
          { value: "year", label: "Godina" },
          { value: "custom", label: t.analytics.customRange },
        ]}
        className="self-start"
      />
      {mode === "month" && (
        <div className="grid grid-cols-2 gap-3 lg:w-[340px]">
          <Select label="Mjesec" value={m} onChange={(e) => go({ mode: "month", month: `${y}-${e.target.value}` })}>
            {MONTHS.map((name, i) => {
              const mm = String(i + 1).padStart(2, "0");
              return (
                <option key={mm} value={mm} disabled={`${y}-${mm}` > maxMonth}>
                  {name}
                </option>
              );
            })}
          </Select>
          <Select
            label="Godina"
            value={y}
            onChange={(e) => {
              const next = `${e.target.value}-${m}`;
              go({ mode: "month", month: next > maxMonth ? maxMonth : next });
            }}
          >
            {years.map((yy) => (
              <option key={yy} value={yy}>
                {yy}
              </option>
            ))}
          </Select>
        </div>
      )}
      {mode === "year" && (
        <Select label="Godina" value={String(year)} wrapClassName="lg:w-[160px]" onChange={(e) => go({ mode: "year", year: e.target.value })}>
          {years.map((yy) => (
            <option key={yy} value={yy}>
              {yy}
            </option>
          ))}
        </Select>
      )}
      {mode === "custom" && (
        <form
          className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            const span = (Date.parse(custom.to) - Date.parse(custom.from)) / 86_400_000;
            if (!custom.from || !custom.to || span < 0 || span > 366 * 5) return setError(t.analytics.invalidRange);
            setError("");
            go({ mode: "custom", from: custom.from, to: custom.to });
          }}
        >
          <TextField label={t.common.from} type="date" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
          <TextField
            label={t.common.to}
            type="date"
            value={custom.to}
            onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
            error={error || undefined}
          />
          <Button type="submit" className="col-span-2 sm:col-span-1">
            {t.common.apply}
          </Button>
        </form>
      )}
    </div>
  );
}
