import type { Metadata } from "next";
import { BudgetManager, type BudgetRow } from "@/components/budgets/BudgetManager";
import { MonthPicker } from "@/components/dashboard/MonthPicker";
import { PageHeader } from "@/components/ui/PageHeader";
import { budgetProgress, listBudgets } from "@/lib/data/budgets";
import { listCategories } from "@/lib/data/categories";
import { getCategoryTotals, getPeriodSummary } from "@/lib/data/stats";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";
import { FIRST_YEAR, fmtMonth, monthEnd, monthKey, monthStart, todayISO } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Budžeti" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function BudgetsPage({ searchParams }: { searchParams: SP }) {
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const thisMonth = monthKey(todayISO());
  const raw = (await searchParams).month;
  const month = typeof raw === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) && raw <= thisMonth ? raw : thisMonth;
  const from = monthStart(month);
  const to = monthEnd(month);

  const [budgets, categories, cats, summary] = await Promise.all([
    listBudgets(),
    listCategories(),
    getCategoryTotals(from, to, "expense"),
    getPeriodSummary(from, to),
  ]);
  const spent = new Map(cats.map((c) => [c.id, c.total]));
  const byId = new Map(categories.map((c) => [c.id, c]));

  const totalB = budgets.find((b) => b.category_id === null);
  const total: BudgetRow | null = totalB ? { id: totalB.id, category: null, progress: budgetProgress(totalB, summary.expense) } : null;
  const rows: BudgetRow[] = budgets
    .filter((b) => b.category_id && byId.has(b.category_id))
    .map((b) => {
      const c = byId.get(b.category_id!)!;
      return {
        id: b.id,
        category: { id: c.id, name: c.name, icon: c.icon, color: c.color },
        progress: budgetProgress(b, spent.get(c.id) ?? 0),
      };
    })
    .sort((a, b) => b.progress.pct - a.progress.pct);

  return (
    <>
      <PageHeader
        title={t.budgets.title}
        subtitle={`${t.budgets.subtitle} · ${fmtMonth(month)}`}
        actions={<MonthPicker value={month} maxMonth={thisMonth} minYear={Math.min(FIRST_YEAR, Number(month.slice(0, 4)))} />}
      />
      <BudgetManager total={total} rows={rows} expenseCategories={categories.filter((c) => c.type === "expense")} />
    </>
  );
}
