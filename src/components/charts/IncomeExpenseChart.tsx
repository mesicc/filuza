"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/lib/i18n/I18nProvider";
import { kS } from "@/lib/utils/format";
import { ChartTooltip } from "./ChartTooltip";

export interface IncomeExpensePoint {
  label: string;
  income: number;
  expense: number;
}

/** Stupci prihoda i rashoda (po mjesecima ili danima). */
export function IncomeExpenseChart({ data, height = 280 }: { data: IncomeExpensePoint[]; height?: number }) {
  const t = useT();
  const dense = data.length > 16;
  return (
    <div style={{ height }} role="img" aria-label={`${t.common.incomes} / ${t.common.expenses}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2} barCategoryGap={dense ? "18%" : "28%"} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--color-ink-2)", fontSize: 12 }}
            // Na uskom ekranu (iPhone) recharts sam preskače oznake koje bi se preklopile.
            interval="preserveStartEnd"
            minTickGap={dense ? 8 : 4}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fill: "var(--color-ink-2)", fontSize: 12 }}
            tickFormatter={(v: number) => kS(v)}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--color-soft)", opacity: 0.6 }} />
          <Bar dataKey="income" name={t.common.incomes} fill="var(--color-income)" radius={[4, 4, 0, 0]} maxBarSize={22} />
          <Bar dataKey="expense" name={t.common.expenses} fill="var(--color-expense)" radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
