"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Select, TextField } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import type { TxFilters } from "@/lib/data/transactions";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import type { Category } from "@/types/database";

/** Filteri su u URL-u: server filtrira, a link se može sačuvati ili podijeliti. */
export function TransactionFilters({ filters, categories }: { filters: TxFilters; categories: Category[] }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(filters.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function push(patch: Record<string, string>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    sp.delete("page");
    start(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  }

  // Pretraga s kratkim odgađanjem dok korisnik kuca.
  useEffect(() => {
    if (q === filters.q) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => push({ q: q.trim() }), 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const cats = categories.filter((c) => filters.type === "all" || c.type === filters.type);
  const active = Boolean(filters.q || filters.type !== "all" || filters.category || filters.from || filters.to || filters.sort !== "date_desc");
  // Na mobitelu su kategorija, datumi i sortiranje skriveni iza dugmeta „Filteri“.
  const detailCount = [filters.category, filters.from, filters.to, filters.sort !== "date_desc"].filter(Boolean).length;
  const [showDetails, setShowDetails] = useState(detailCount > 0);

  return (
    <div className={cn("grid gap-3 transition-opacity", pending && "opacity-70")} aria-busy={pending}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <Segmented
          label={t.common.type}
          value={filters.type}
          onChange={(v) => push({ type: v === "all" ? "" : v, category: "" })}
          options={[
            { value: "all", label: t.common.all },
            { value: "income", label: t.common.incomes },
            { value: "expense", label: t.common.expenses },
          ]}
          className="self-start"
        />
        <TextField
          label={t.transactions.search}
          type="search"
          placeholder={t.transactions.search}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          icon={<Icon name="search" size={18} />}
          wrapClassName="flex-1 [&_label]:sr-only [&>div:first-child]:hidden"
        />
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="justify-self-start md:hidden"
        aria-expanded={showDetails}
        aria-controls="tx-filter-details"
        onClick={() => setShowDetails((v) => !v)}
      >
        <Icon name="sliders-horizontal" size={16} />
        {t.transactions.moreFilters}
        {detailCount > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white">{detailCount}</span>
        )}
        <Icon name="chevron-down" size={16} className={cn("transition-transform", showDetails && "rotate-180")} />
      </Button>
      {/* Mobitel: kategorija i sortiranje u punoj širini, datumi jedan pored drugog.
          Tablet: 2 × 2. Desktop: sve u jednom redu. */}
      <div id="tx-filter-details" className={cn("grid-cols-2 gap-3 md:grid xl:grid-cols-4", showDetails ? "grid" : "hidden")}>
        <Select
          wrapClassName="col-span-2 md:col-span-1"
          label={t.common.category}
          value={filters.category}
          onChange={(e) => push({ category: e.target.value })}
        >
          <option value="">{t.transactions.allCategories}</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {filters.type === "all" ? ` (${c.type === "income" ? t.common.income : t.common.expense})` : ""}
            </option>
          ))}
        </Select>
        <TextField label={t.common.from} type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => push({ from: e.target.value })} />
        <TextField label={t.common.to} type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => push({ to: e.target.value })} />
        <Select wrapClassName="col-span-2 md:col-span-1" label="Sortiranje" value={filters.sort} onChange={(e) => push({ sort: e.target.value === "date_desc" ? "" : e.target.value })}>
          <option value="date_desc">{t.transactions.sortNewest}</option>
          <option value="date_asc">{t.transactions.sortOldest}</option>
          <option value="amount_desc">{t.transactions.sortHighest}</option>
          <option value="amount_asc">{t.transactions.sortLowest}</option>
        </Select>
      </div>
      {active && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              start(() => router.replace(pathname, { scroll: false }));
            }}
          >
            <Icon name="x" size={16} />
            {t.transactions.clearFilters}
          </Button>
        </div>
      )}
    </div>
  );
}
