"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/lib/i18n/I18nProvider";
import { kS } from "@/lib/utils/format";
import { ChartTooltip } from "./ChartTooltip";
import type { IncomeExpensePoint } from "./IncomeExpenseChart";

/** Linije prihoda i rashoda kroz vrijeme (statistika). */
export function TrendChart({ data, height = 300 }: { data: IncomeExpensePoint[]; height?: number }) {
  const t = useT();
  return (
    <div style={{ height }} role="img" aria-label={`${t.common.incomes} / ${t.common.expenses}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="fz-inc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-income)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--color-income)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="fz-exp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-expense)" stopOpacity={0.2} />
              <stop offset="100%" stopColor="var(--color-expense)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--color-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--color-ink-2)", fontSize: 12 }}
            minTickGap={16}
          />
          <YAxis tickLine={false} axisLine={false} width={48} tick={{ fill: "var(--color-ink-2)", fontSize: 12 }} tickFormatter={(v: number) => kS(v)} />
          <Tooltip content={<ChartTooltip />} />
          <Area type="monotone" dataKey="income" name={t.common.incomes} stroke="var(--color-income)" strokeWidth={2} fill="url(#fz-inc)" />
          <Area type="monotone" dataKey="expense" name={t.common.expenses} stroke="var(--color-expense)" strokeWidth={2} fill="url(#fz-exp)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
