import type { Metadata } from "next";
import { AddTransactionButton } from "@/components/transactions/AddTransactionButton";
import { TransactionFilters } from "@/components/transactions/TransactionFilters";
import { TransactionList } from "@/components/transactions/TransactionList";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/primitives";
import { listCategories } from "@/lib/data/categories";
import { PAGE_SIZE, listTransactions, parseTxFilters } from "@/lib/data/transactions";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";

export const metadata: Metadata = { title: "Transakcije" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function TransactionsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const filters = parseTxFilters(sp);
  const [{ rows, total }, categories] = await Promise.all([listTransactions(filters), listCategories()]);
  const filtered = Boolean(filters.q || filters.type !== "all" || filters.category || filters.from || filters.to);

  const hrefFor = (page: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "page") p.set(k, v);
    if (page > 1) p.set("page", String(page));
    return `/transactions${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title={t.transactions.title}
        subtitle={t.transactions.subtitle}
        actions={
          <>
            <AddTransactionButton txType="income" variant="secondary" label={t.transactions.addIncome} />
            <AddTransactionButton txType="expense" label={t.transactions.addExpense} />
          </>
        }
      />
      <Card className="mb-5">
        <TransactionFilters filters={filters} categories={categories} />
      </Card>
      <Card>
        {rows.length ? (
          <>
            <TransactionList rows={rows} />
            <Pagination
              page={filters.page}
              pageSize={PAGE_SIZE}
              total={total}
              hrefFor={hrefFor}
              labels={{ showing: t.transactions.showing, of: t.transactions.of, previous: t.common.previous, next: t.common.next }}
            />
          </>
        ) : (
          <EmptyState
            icon={filtered ? "search-x" : "arrow-left-right"}
            title={t.transactions.emptyTitle}
            text={filtered ? t.transactions.emptyFiltered : t.dashboard.emptyText}
            action={filtered ? undefined : <AddTransactionButton label={t.dashboard.emptyCta} />}
          />
        )}
      </Card>
    </>
  );
}
