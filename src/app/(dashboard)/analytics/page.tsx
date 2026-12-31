import type { Metadata } from "next";
import { AnalyticsFilter, type RangeMode } from "@/components/analytics/AnalyticsFilter";
import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { IncomeExpenseChart } from "@/components/charts/IncomeExpenseChart";
import { TrendChart } from "@/components/charts/TrendChart";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { Card, IconTile } from "@/components/ui/primitives";
import { getCategoryTotals, getDailyTotals, getMonthlyTotals, getPeriodSummary } from "@/lib/data/stats";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";
import { cn } from "@/lib/utils/cn";
import {
  MONTHS,
  addDays,
  daysBetween,
  FIRST_YEAR,
  fmtDate,
  fmtMonth,
  fmtMonthShort,
  isValidISODate,
  monthEnd,
  monthKey,
  monthStart,
  todayISO,
} from "@/lib/utils/dates";
import { money, pctChange, pctS } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Statistika" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const str = (v: unknown) => (typeof v === "string" ? v : "");

export default async function AnalyticsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const cur = ctx.currency;
  const today = todayISO();
  const thisMonth = monthKey(today);
  const thisYear = Number(today.slice(0, 4));

  // ---- Period iz URL-a (s validacijom) ----
  let mode: RangeMode = (["month", "year", "custom"] as const).includes(str(sp.mode) as RangeMode) ? (str(sp.mode) as RangeMode) : "month";
  const monthParam = /^\d{4}-(0[1-9]|1[0-2])$/.test(str(sp.month)) && str(sp.month) <= thisMonth ? str(sp.month) : thisMonth;
  const yearParam = /^\d{4}$/.test(str(sp.year)) && Number(str(sp.year)) <= thisYear && Number(str(sp.year)) >= 2000 ? Number(str(sp.year)) : thisYear;
  let from: string;
  let to: string;
  if (mode === "custom" && isValidISODate(str(sp.from)) && isValidISODate(str(sp.to)) && str(sp.from) <= str(sp.to) && daysBetween(str(sp.from), str(sp.to)) <= 366 * 5) {
    from = str(sp.from);
    to = str(sp.to);
  } else if (mode === "year") {
    from = `${yearParam}-01-01`;
    to = `${yearParam}-12-31`;
  } else {
    if (mode === "custom") mode = "month";
    from = monthStart(monthParam);
    to = monthEnd(monthParam);
  }
  const days = daysBetween(from, to);
  const prevTo = addDays(from, -1);
  const prevFrom = mode === "month" ? monthStart(monthKey(prevTo)) : mode === "year" ? `${Number(from.slice(0, 4)) - 1}-01-01` : addDays(prevTo, -(days - 1));
  // Dani koji su protekli (za prosjek tekućeg perioda ne računamo budućnost).
  const elapsed = to > today ? Math.max(1, from > today ? 0 : daysBetween(from, today)) : days;
  const daily = days <= 62;
  const year = Number(to.slice(0, 4));

  const [summary, prev, series, expCats, incCats, yearly] = await Promise.all([
    getPeriodSummary(from, to),
    getPeriodSummary(prevFrom, prevTo),
    daily ? getDailyTotals(from, to) : getMonthlyTotals(from, to),
    getCategoryTotals(from, to, "expense"),
    getCategoryTotals(from, to, "income"),
    getMonthlyTotals(`${year}-01-01`, `${year}-12-31`),
  ]);

  const avgDaily = summary.expense / elapsed;
  const mostUsed = [...expCats, ...incCats].sort((a, b) => b.count - a.count || b.total - a.total)[0];
  const periodLabel = mode === "month" ? fmtMonth(from) : mode === "year" ? String(year) : `${fmtDate(from)} – ${fmtDate(to)}`;
  const empty = summary.txCount === 0;

  const compareRows = [
    { label: t.common.incomes, cur: summary.income, prev: prev.income, goodUp: true },
    { label: t.common.expenses, cur: summary.expense, prev: prev.expense, goodUp: false },
    { label: t.analytics.net, cur: summary.net, prev: prev.net, goodUp: true },
  ];

  const yearlyTotals = yearly.reduce((a, p) => ({ income: a.income + p.income, expense: a.expense + p.expense }), { income: 0, expense: 0 });

  return (
    <div className="grid gap-5">
      <PageHeader title={t.analytics.title} subtitle={`${t.analytics.subtitle} · ${periodLabel}`} />
      <Card>
        <AnalyticsFilter
          mode={mode}
          month={monthParam}
          year={yearParam}
          from={from}
          to={to}
          maxMonth={thisMonth}
          years={Array.from({ length: Math.max(1, thisYear - FIRST_YEAR + 1) }, (_, i) => thisYear - i)}
        />
      </Card>

      {empty ? (
        <Card>
          <EmptyState icon="chart-column" title={t.transactions.emptyTitle} text={t.transactions.emptyFiltered} />
        </Card>
      ) : (
        <>
          <section aria-label="Pokazatelji" className="grid grid-cols-2 gap-3 tb:gap-4 xl:grid-cols-4">
            <StatCard label={t.common.incomes} value={money(summary.income, cur)} icon="arrow-down-left" tone="income" delta={pctChange(summary.income, prev.income)} />
            <StatCard
              label={t.common.expenses}
              value={money(summary.expense, cur)}
              icon="arrow-up-right"
              tone="expense"
              delta={pctChange(summary.expense, prev.expense)}
              goodWhen="down"
            />
            <StatCard
              label={t.analytics.avgDaily}
              value={money(avgDaily, cur)}
              icon="calendar-days"
              hint={`${elapsed} ${elapsed === 1 ? "dan" : "dana"}`}
            />
            <StatCard
              label={t.analytics.difference}
              value={money(summary.net, cur)}
              icon="scale"
              tone={summary.net < 0 ? "expense" : "income"}
              hint={
                summary.net < 0
                  ? `${t.dashboard.differenceExplain} · ${t.dashboard.overspent.toLowerCase()}`
                  : summary.savingsRate == null
                    ? t.dashboard.differenceExplain
                    : `${t.dashboard.differenceExplain} · ${pctS(summary.savingsRate)} ${t.dashboard.ofIncome}`
              }
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <SectionTitle title={t.analytics.maxExpense} subtitle={periodLabel} />
              {summary.maxExpense ? (
                <div className="flex items-center gap-3.5">
                  <IconTile icon="receipt" color="#DC2626" size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold text-ink">{summary.maxExpense.title}</p>
                    <p className="text-[13px] text-ink-2">{fmtDate(summary.maxExpense.date)}</p>
                  </div>
                  <p className="amount text-[18px] text-expense-text">{money(summary.maxExpense.amount, cur)}</p>
                </div>
              ) : (
                <p className="text-[14px] text-ink-2">{t.dashboard.noExpenses}</p>
              )}
            </Card>
            <Card>
              <SectionTitle title={t.analytics.topCategory} subtitle={periodLabel} />
              {mostUsed ? (
                <div className="flex items-center gap-3.5">
                  <IconTile icon={mostUsed.icon} color={mostUsed.color} size={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold text-ink">{mostUsed.name}</p>
                    <p className="text-[13px] text-ink-2">
                      {mostUsed.count} {t.analytics.times}
                    </p>
                  </div>
                  <p className="amount text-[18px] text-ink">{money(mostUsed.total, cur)}</p>
                </div>
              ) : (
                <p className="text-[14px] text-ink-2">—</p>
              )}
            </Card>
          </div>

          <Card>
            <SectionTitle title={t.analytics.overTime} subtitle={daily ? "Po danima" : "Po mjesecima"} />
            <TrendChart
              data={series.map((p) => ({
                label: daily ? `${Number(p.date.slice(8, 10))}.${Number(p.date.slice(5, 7))}.` : fmtMonthShort(p.date),
                income: p.income,
                expense: p.expense,
              }))}
            />
          </Card>

          <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            <Card>
              <SectionTitle title={t.analytics.byCategory} subtitle={periodLabel} />
              {expCats.length ? <CategoryDonut data={expCats} totalLabel={t.common.expenses} /> : <p className="text-[14px] text-ink-2">{t.dashboard.noExpenses}</p>}
            </Card>
            <Card>
              <SectionTitle title={t.analytics.comparison} subtitle={`${t.analytics.previous}: ${fmtDate(prevFrom)} – ${fmtDate(prevTo)}`} />
              <table className="w-full text-[14px]">
                <thead>
                  <tr className="border-b border-divider text-left text-[12.5px] text-ink-2">
                    <th className="py-2 font-medium">
                      <span className="sr-only">Stavka</span>
                    </th>
                    <th className="py-2 text-right font-medium">{t.analytics.current}</th>
                    {/* Na mobitelu je prethodni period ispod trenutnog iznosa, ne u svojoj koloni. */}
                    <th className="hidden py-2 text-right font-medium tb:table-cell">{t.analytics.previous}</th>
                    <th className="py-2 pl-3 text-right font-medium">{t.analytics.change}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-divider">
                  {compareRows.map((r) => {
                    const d = pctChange(r.cur, r.prev);
                    const good = d == null ? null : r.goodUp ? d >= 0 : d <= 0;
                    return (
                      <tr key={r.label}>
                        <td className="py-3 font-medium text-ink">{r.label}</td>
                        <td className="py-3 text-right whitespace-nowrap tnum">
                          <span className="font-semibold text-ink">{money(r.cur, cur)}</span>
                          <span className="block text-[12px] text-ink-2 tb:hidden">
                            {t.analytics.before} {money(r.prev, cur)}
                          </span>
                        </td>
                        <td className="hidden py-3 pl-3 text-right whitespace-nowrap text-ink-2 tnum tb:table-cell">{money(r.prev, cur)}</td>
                        <td
                          className={cn(
                            "py-3 pl-3 text-right whitespace-nowrap font-semibold tnum",
                            good == null ? "text-ink-2" : good ? "text-income-text" : "text-expense-text",
                          )}
                        >
                          {d == null ? "—" : `${d >= 0 ? "+" : "−"}${pctS(Math.abs(d))}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {incCats.length > 0 && (
                <div className="mt-6">
                  <p className="mb-3 text-[13.5px] font-semibold text-ink">Izvori prihoda</p>
                  <ul className="grid gap-2.5">
                    {incCats.map((c) => (
                      <li key={c.id} className="flex items-center gap-3">
                        <IconTile icon={c.icon} color={c.color} size={28} />
                        <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{c.name}</span>
                        <span className="text-[14px] font-semibold text-income-text tnum">{money(c.total, cur)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      <Card>
        <SectionTitle title={`${t.analytics.yearly} ${year}`} subtitle={`${t.common.incomes} ${money(yearlyTotals.income, cur)} · ${t.common.expenses} ${money(yearlyTotals.expense, cur)}`} />
        <IncomeExpenseChart data={yearly.map((p) => ({ label: MONTHS[Number(p.date.slice(5, 7)) - 1].slice(0, 3), income: p.income, expense: p.expense }))} height={240} />
        {/* Mobitel: kratki nazivi mjeseci i manji font, pa sve četiri kolone stanu bez klizanja. */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-[12.5px] tb:text-[13.5px]">
            <thead>
              <tr className="border-b border-divider text-left text-[12.5px] text-ink-2">
                <th className="py-2 pr-2 font-medium">Mjesec</th>
                <th className="py-2 pl-2 text-right font-medium">{t.common.incomes}</th>
                <th className="py-2 pl-2 text-right font-medium">{t.common.expenses}</th>
                <th className="py-2 pl-2 text-right font-medium">{t.analytics.net}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {yearly.map((p) => {
                const net = p.income - p.expense;
                return (
                  <tr key={p.date}>
                    <td className="py-2 pr-2 text-ink">
                      <span className="tb:hidden">{MONTHS[Number(p.date.slice(5, 7)) - 1].slice(0, 3)}</span>
                      <span className="hidden tb:inline">{MONTHS[Number(p.date.slice(5, 7)) - 1]}</span>
                    </td>
                    <td className="py-2 pl-2 text-right whitespace-nowrap text-income-text tnum">{money(p.income, cur)}</td>
                    <td className="py-2 pl-2 text-right whitespace-nowrap text-ink tnum">{money(p.expense, cur)}</td>
                    <td className={cn("py-2 pl-2 text-right whitespace-nowrap font-semibold tnum", net < 0 ? "text-expense-text" : "text-ink")}>
                      {money(net, cur)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
