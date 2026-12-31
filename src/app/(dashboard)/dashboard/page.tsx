import type { Metadata } from "next";
import Link from "next/link";
import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { IncomeExpenseChart } from "@/components/charts/IncomeExpenseChart";
import { BalanceEditor } from "@/components/dashboard/BalanceEditor";
import { BudgetBar, NoBudget } from "@/components/dashboard/BudgetSummary";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { StatCard } from "@/components/dashboard/StatCard";
import { AddTransactionButton } from "@/components/transactions/AddTransactionButton";
import { TransactionList } from "@/components/transactions/TransactionList";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader, SectionTitle } from "@/components/ui/PageHeader";
import { Card, IconTile } from "@/components/ui/primitives";
import { budgetProgress, listBudgets } from "@/lib/data/budgets";
import { listCategories } from "@/lib/data/categories";
import { debtTotals, listDebts } from "@/lib/data/debts";
import { getBalanceAnchor, getBalanceUntil, getCategoryTotals, getMonthlyTotals, getPeriodSummary, hasAnyTransaction } from "@/lib/data/stats";
import { recentTransactions } from "@/lib/data/transactions";
import { getDictionary } from "@/lib/i18n";
import { Icon } from "@/lib/icons";
import { getAppContext } from "@/lib/session";
import { cn } from "@/lib/utils/cn";
import { FIRST_YEAR, fmtDate, fmtMonth, fmtMonthShort, monthEnd, monthKey, monthStart, shiftMonth, todayISO } from "@/lib/utils/dates";
import { money, pctChange, pctS, vocative } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Dashboard" };

type SP = Promise<Record<string, string | string[] | undefined>>;

function parseMonth(v: unknown, max: string): string {
  return typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v <= max && v >= "2000-01" ? v : max;
}

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const cur = ctx.currency;
  const thisMonth = monthKey(todayISO());
  const month = parseMonth((await searchParams).month, thisMonth);
  const from = monthStart(month);
  const to = monthEnd(month);
  const prev = shiftMonth(month, -1);

  const [any, summary, prevSummary, balance, series, cats, recent, budgets, allCats, anchor, balanceNow, debts] = await Promise.all([
    hasAnyTransaction(),
    getPeriodSummary(from, to),
    getPeriodSummary(monthStart(prev), monthEnd(prev)),
    getBalanceUntil(to),
    getMonthlyTotals(monthStart(shiftMonth(month, -11)), to),
    getCategoryTotals(from, to, "expense"),
    recentTransactions(10),
    listBudgets(),
    listCategories(),
    getBalanceAnchor(),
    getBalanceUntil(todayISO()),
    listDebts(),
  ]);
  const owed = debtTotals(debts);
  const catName = new Map(allCats.map((c) => [c.id, c.name]));

  const firstName = ctx.fullName.trim().split(/\s+/)[0] ?? "";
  const header = (
    <PageHeader
      title={firstName ? `${t.dashboard.greeting}, ${vocative(firstName)}` : t.nav.dashboard}
      subtitle={t.dashboard.subtitle}
      // Nova transakcija: „+“ u donjoj traci (mobitel) i dugme u gornjoj traci (tablet, desktop).
      actions={<MonthPicker value={month} maxMonth={thisMonth} minYear={Math.min(FIRST_YEAR, Number(month.slice(0, 4)))} />}
    />
  );

  if (!any) {
    return (
      <>
        {header}
        <Card>
          <EmptyState
            icon="wallet"
            title={t.dashboard.emptyTitle}
            text={t.dashboard.emptyText}
            action={<AddTransactionButton label={t.dashboard.emptyCta} size="lg" />}
          />
        </Card>
      </>
    );
  }

  const incDelta = pctChange(summary.income, prevSummary.income);
  const expDelta = pctChange(summary.expense, prevSummary.expense);
  const top = cats[0];
  const spentDiff = summary.expense - prevSummary.expense;
  const spentPct = pctChange(summary.expense, prevSummary.expense);

  const spentByCat = new Map(cats.map((c) => [c.id, c.total]));
  const totalBudget = budgets.find((b) => b.category_id === null);
  const catBudgets = budgets
    .filter((b) => b.category_id)
    .map((b) => ({ b, p: budgetProgress(b, spentByCat.get(b.category_id!) ?? 0) }))
    .sort((a, b) => b.p.pct - a.p.pct)
    .slice(0, 3);

  return (
    <div className="grid gap-5">
      {header}

      <section aria-label="Pregled" className="grid grid-cols-2 gap-3 tb:gap-4 xl:grid-cols-4">
        <StatCard
          label={t.dashboard.totalIncome}
          value={money(summary.income, cur)}
          icon="arrow-down-left"
          tone="income"
          delta={incDelta}
          goodWhen="up"
          hint={incDelta != null ? t.dashboard.vsPrevious : fmtMonth(month)}
        />
        <StatCard
          label={t.dashboard.totalExpense}
          value={money(summary.expense, cur)}
          icon="arrow-up-right"
          tone="expense"
          delta={expDelta}
          goodWhen="down"
          hint={expDelta != null ? t.dashboard.vsPrevious : fmtMonth(month)}
        />
        <StatCard
          label={t.dashboard.balance}
          value={money(balance, cur)}
          icon="wallet"
          tone="neutral"
          action={<BalanceEditor current={balanceNow} anchor={anchor} />}
          hint={
            anchor
              ? `${t.balance.manualHint} ${fmtDate(anchor.on)}: ${money(anchor.amount, cur)} ${t.balance.plusChanges}`
              : t.dashboard.balanceHint
          }
        />
        {/* Razlika = prihodi − rashodi odabranog mjeseca; postotak = koliki je to dio prihoda. */}
        <StatCard
          label={t.dashboard.difference}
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

      {/* Od 1024px (iPad položeno) grafikon i kategorije stoje jedno pored drugog. */}
      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <Card>
          <SectionTitle title={t.dashboard.chartTitle} subtitle={t.dashboard.chartSubtitle} />
          <IncomeExpenseChart
            data={series.map((p) => ({ label: fmtMonthShort(p.date), income: p.income, expense: p.expense }))}
          />
        </Card>
        <Card>
          <SectionTitle title={t.dashboard.donutTitle} subtitle={fmtMonth(month)} />
          {cats.length ? (
            <CategoryDonut data={cats} totalLabel={t.common.expenses} />
          ) : (
            <EmptyState compact icon="chart-pie" title={t.dashboard.noExpenses} />
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card>
          <SectionTitle
            title={t.dashboard.recentTitle}
            right={
              <Link href="/transactions" className="shrink-0 text-[13.5px] font-semibold text-accent hover:underline">
                {t.dashboard.viewAll} →
              </Link>
            }
          />
          <TransactionList rows={recent} />
        </Card>

        <div className="grid content-start gap-5">
          <Card>
            <SectionTitle title={t.dashboard.topCategory} subtitle={fmtMonth(month)} />
            {top ? (
              <div className="flex items-center gap-3.5">
                <IconTile icon={top.icon} color={top.color} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-semibold text-ink">{top.name}</p>
                  <p className="text-[13px] text-ink-2">
                    {top.count} {t.transactions.count} ·{" "}
                    {summary.expense > 0 ? `${Math.round((top.total / summary.expense) * 100)}%` : "—"}
                  </p>
                </div>
                <p className="amount text-[18px] text-ink">{money(top.total, cur)}</p>
              </div>
            ) : (
              <p className="text-[14px] text-ink-2">{t.dashboard.noExpenses}</p>
            )}
          </Card>

          <Card>
            <SectionTitle title={t.dashboard.comparison} subtitle={`${fmtMonth(month)} · ${fmtMonth(prev)}`} />
            <div className="flex items-center gap-3.5">
              <span
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-[14px]",
                  spentDiff > 0 ? "bg-expense-soft text-expense-text" : "bg-income-soft text-income-text",
                )}
              >
                <Icon name={spentDiff > 0 ? "trending-up" : "trending-down"} size={22} />
              </span>
              <div className="min-w-0">
                <p className="amount text-[18px] text-ink">
                  {spentDiff === 0 ? t.dashboard.same : `${money(Math.abs(spentDiff), cur)} ${spentDiff > 0 ? t.dashboard.morePercent : t.dashboard.lessPercent}`}
                </p>
                <p className="text-[13px] text-ink-2">
                  {money(summary.expense, cur)} vs {money(prevSummary.expense, cur)}
                  {spentPct != null && ` (${spentPct >= 0 ? "+" : "−"}${pctS(Math.abs(spentPct))})`}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle
              title={t.debts.title}
              right={
                <Link href="/debts" className="shrink-0 text-[13.5px] font-semibold text-accent hover:underline">
                  {owed.receivableCount + owed.payableCount ? t.common.edit : t.common.add} →
                </Link>
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-control bg-income-soft/60 px-3.5 py-3">
                <p className="text-[12.5px] font-medium text-ink-2">{t.debts.owedToYou}</p>
                <p className="amount text-[17px] text-income-text">{money(owed.receivable, cur)}</p>
                <p className="text-[12px] text-ink-2">
                  {owed.receivableCount} {t.debts.open}
                </p>
              </div>
              <div className="rounded-control bg-expense-soft/60 px-3.5 py-3">
                <p className="text-[12.5px] font-medium text-ink-2">{t.debts.youOwe}</p>
                <p className="amount text-[17px] text-expense-text">{money(owed.payable, cur)}</p>
                <p className="text-[12px] text-ink-2">
                  {owed.payableCount} {t.debts.open}
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <SectionTitle
              title={t.dashboard.budgetTitle}
              subtitle={fmtMonth(month)}
              right={
                <Link href="/budgets" className="shrink-0 text-[13.5px] font-semibold text-accent hover:underline">
                  {t.nav.budgets} →
                </Link>
              }
            />
            {totalBudget || catBudgets.length ? (
              <div className="grid gap-4">
                {totalBudget && (
                  <BudgetBar p={budgetProgress(totalBudget, summary.expense)} label={t.budgets.total} t={t} currency={cur} size="lg" />
                )}
                {catBudgets.map(({ b, p }) => (
                  <BudgetBar
                    key={b.id}
                    p={p}
                    label={catName.get(b.category_id!) ?? t.common.category}
                    t={t}
                    currency={cur}
                  />
                ))}
              </div>
            ) : (
              <NoBudget t={t} />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
