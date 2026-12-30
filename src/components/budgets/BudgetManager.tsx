"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { BudgetBarClient } from "./BudgetBarClient";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select, TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SectionTitle } from "@/components/ui/PageHeader";
import { Card, IconTile } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { deleteBudget, saveBudget } from "@/lib/actions/budgets";
import type { BudgetProgress } from "@/lib/data/budgets";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { CURRENCIES, amountInput } from "@/lib/utils/format";
import { budgetSchema } from "@/lib/validations/budget";
import { fieldErrors } from "@/lib/validations/common";
import type { Category } from "@/types/database";

export interface BudgetRow {
  id: string;
  category: Pick<Category, "id" | "name" | "icon" | "color"> | null;
  progress: BudgetProgress;
}

export function BudgetManager({
  total,
  rows,
  expenseCategories,
}: {
  total: BudgetRow | null;
  rows: BudgetRow[];
  expenseCategories: Category[];
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<{ row?: BudgetRow; kind: "total" | "category" } | null>(null);
  const [removing, setRemoving] = useState<BudgetRow | null>(null);
  const toast = useToast();
  const [pending, start] = useTransition();
  const used = new Set(rows.map((r) => r.category?.id));
  const free = expenseCategories.filter((c) => !used.has(c.id));

  const actions = (r: BudgetRow, label: string) => (
    <div className="flex shrink-0">
      <IconButton label={`${t.common.edit}: ${label}`} size={36} onClick={() => setEditing({ row: r, kind: r.category ? "category" : "total" })}>
        <Icon name="pencil" size={16} />
      </IconButton>
      <IconButton
        label={`${t.common.delete}: ${label}`}
        size={36}
        onClick={() => setRemoving(r)}
        className="hover:bg-expense-soft! hover:text-expense-text!"
      >
        <Icon name="trash-2" size={16} />
      </IconButton>
    </div>
  );

  return (
    <div className="grid gap-5">
      <Card>
        <SectionTitle title={t.budgets.total} subtitle={t.budgets.appliesMonthly} right={total && actions(total, t.budgets.total)} />
        {total ? (
          <BudgetBarClient p={total.progress} label={t.budgets.spent} size="lg" />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-dashed border-border px-4 py-4">
            <p className="text-[14px] text-ink-2">{t.budgets.emptyText}</p>
            <Button size="sm" onClick={() => setEditing({ kind: "total" })}>
              <Icon name="plus" size={16} />
              {t.budgets.add}
            </Button>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle
          stack
          title={t.budgets.perCategory}
          right={
            <Button size="sm" variant="secondary" disabled={!free.length} onClick={() => setEditing({ kind: "category" })}>
              <Icon name="plus" size={16} />
              {t.budgets.addCategory}
            </Button>
          }
        />
        {rows.length ? (
          <ul className="grid gap-5">
            {rows.map((r) => (
              <li key={r.id} className="flex items-start gap-3">
                <IconTile icon={r.category!.icon} color={r.category!.color} size={40} />
                <div className="min-w-0 flex-1">
                  <BudgetBarClient p={r.progress} label={r.category!.name} />
                </div>
                {actions(r, r.category!.name)}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact icon="piggy-bank" title={t.budgets.emptyTitle} text={t.budgets.emptyText} />
        )}
      </Card>

      {editing && (
        <BudgetModal
          row={editing.row}
          kind={editing.kind}
          categories={editing.row?.category ? expenseCategories : free}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        busy={pending}
        title={t.budgets.deleteTitle}
        description={t.budgets.deleteText}
        onConfirm={() =>
          removing &&
          start(async () => {
            const res = await deleteBudget(removing.id);
            toast(res.ok ? (res.message ?? t.budgets.deleted) : res.error, res.ok ? "ok" : "error");
            if (res.ok) setRemoving(null);
          })
        }
      />
    </div>
  );
}

function BudgetModal({
  row,
  kind,
  categories,
  onClose,
}: {
  row?: BudgetRow;
  kind: "total" | "category";
  categories: Category[];
  onClose: () => void;
}) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [categoryId, setCategoryId] = useState(row?.category?.id ?? categories[0]?.id ?? "");
  const [amount, setAmount] = useState(row ? amountInput(row.progress.limit) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { category_id: kind === "total" ? null : categoryId, amount };
    const parsed = budgetSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = await saveBudget(input);
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? t.budgets.saved);
      onClose();
    });
  }

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={row ? t.budgets.editTitle : t.budgets.newTitle}
      width={460}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="budget-form" busy={pending} busyText={t.common.saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id="budget-form" onSubmit={submit} noValidate className="grid gap-4">
        {kind === "total" ? (
          <p className="rounded-control bg-bg px-3 py-2.5 text-[14px] font-medium text-ink">{t.budgets.totalOption}</p>
        ) : categories.length ? (
          <Select
            label={t.common.category}
            value={categoryId}
            disabled={!!row}
            onChange={(e) => setCategoryId(e.target.value)}
            error={errors.category_id}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        ) : (
          <p className="text-[14px] text-ink-2">{t.budgets.noCategoriesLeft}</p>
        )}
        <TextField
          label={t.budgets.limit}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
          className="amount"
          trailing={<span className="px-3 text-[14px] font-semibold text-ink-2">{CURRENCIES[currency].symbol}</span>}
          data-autofocus
        />
        <p className="text-[13px] text-ink-2">{t.budgets.appliesMonthly}.</p>
      </form>
    </Modal>
  );
}
