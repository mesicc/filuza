"use client";

import { useMemo, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select, TextArea, TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { Card, IconTile } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import {
  createRecurring,
  deleteRecurring,
  processRecurringNow,
  setRecurringActive,
  updateRecurring,
} from "@/lib/actions/recurring";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { fmtDate, todayISO } from "@/lib/utils/dates";
import { CURRENCIES, amountInput, money, signedMoney } from "@/lib/utils/format";
import { fieldErrors } from "@/lib/validations/common";
import { recurringSchema } from "@/lib/validations/recurring";
import type { Category, RecurringTransaction, TxType } from "@/types/database";

export function RecurringManager({ items, categories }: { items: RecurringTransaction[]; categories: Category[] }) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [editing, setEditing] = useState<{ item?: RecurringTransaction } | null>(null);
  const [removing, setRemoving] = useState<RecurringTransaction | null>(null);
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const today = todayISO();

  const isEnded = (r: RecurringTransaction) => Boolean(r.end_date && r.next_run > r.end_date);
  const active = items.filter((r) => r.is_active && !isEnded(r));
  const monthlyIncome = active.filter((r) => r.type === "income").reduce((s, r) => s + r.amount, 0);
  const monthlyExpense = active.filter((r) => r.type === "expense").reduce((s, r) => s + r.amount, 0);

  function toggle(r: RecurringTransaction) {
    setBusyId(r.id);
    start(async () => {
      const res = await setRecurringActive(r.id, !r.is_active);
      toast(res.ok ? (r.is_active ? t.recurring.paused : t.recurring.active) : res.error, res.ok ? "ok" : "error");
      setBusyId(null);
    });
  }

  function processNow() {
    setBusyId("process");
    start(async () => {
      const res = await processRecurringNow();
      if (!res.ok) toast(res.error, "error");
      else toast(res.data?.created ? `${t.recurring.processed} ${res.data.created}` : t.recurring.nothingDue);
      setBusyId(null);
    });
  }

  return (
    <>
      {/* Mobitel: dva dugmeta jedno pored drugog u punoj širini; od tableta desno. */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 tb:flex tb:flex-wrap tb:items-center tb:justify-end">
        <Button variant="secondary" onClick={processNow} busy={busyId === "process"} disabled={!items.length} className="gap-1.5! px-2.5! text-[14px]! tb:gap-2! tb:px-[18px]! tb:text-[15px]!">
          <Icon name="refresh-cw" size={16} />
          {t.recurring.processNow}
        </Button>
        <Button onClick={() => setEditing({})} disabled={!categories.length} className="gap-1.5! px-2.5! text-[14px]! tb:gap-2! tb:px-[18px]! tb:text-[15px]!">
          <Icon name="plus" size={18} />
          {t.recurring.add}
        </Button>
      </div>

      {items.length ? (
        <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
          <Card className="p-0! tb:p-0!">
            <ul className="divide-y divide-divider">
              {items.map((r) => {
                const c = catById.get(r.category_id);
                const ended = isEnded(r);
                const status = ended ? (
                  t.recurring.ended
                ) : !r.is_active ? (
                  t.recurring.paused
                ) : (
                  <>
                    {t.recurring.nextRun}: <span className={cn("tnum", r.next_run <= today && "font-semibold text-warn")}>{fmtDate(r.next_run)}</span>
                  </>
                );
                return (
                  <li key={r.id} className={cn("flex items-center gap-1 px-4 py-3 tb:gap-3 tb:px-5 tb:py-3.5", (!r.is_active || ended) && "opacity-65")}>
                    {/* Mobitel: dodir na red otvara uređivanje, iznos i dospijeće su ispod naziva. */}
                    <button
                      type="button"
                      onClick={() => setEditing({ item: r })}
                      aria-label={`${t.common.edit}: ${r.title}`}
                      className="-m-1.5 flex min-w-0 flex-1 items-center gap-3 rounded-control p-1.5 text-left transition-colors active:bg-bg tb:pointer-events-none"
                    >
                      <IconTile icon={c?.icon ?? "repeat"} color={c?.color ?? "#94A3B8"} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-semibold text-ink">{r.title}</span>
                        <span className="block truncate text-[12.5px] text-ink-2">
                          {c?.name} · {t.recurring.monthly}, {r.day_of_month}. {t.recurring.dayOfMonth.toLowerCase()}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 tb:hidden">
                          <span className={cn("amount text-[14px]", r.type === "income" ? "text-income-text" : "text-ink")}>
                            {signedMoney(r.amount, r.type, currency)}
                          </span>
                          <span className="text-[12px] text-ink-2">{status}</span>
                        </span>
                      </span>
                    </button>
                    <div className="hidden shrink-0 text-right tb:block">
                      <p className={cn("amount text-[14.5px]", r.type === "income" ? "text-income-text" : "text-ink")}>
                        {signedMoney(r.amount, r.type, currency)}
                      </p>
                      <p className="text-[12px] text-ink-2">{status}</p>
                    </div>
                    <div className="flex shrink-0">
                      {!ended && (
                        <IconButton
                          label={`${r.is_active ? t.recurring.pause : t.recurring.resume}: ${r.title}`}
                          size={36}
                          disabled={busyId === r.id}
                          onClick={() => toggle(r)}
                        >
                          <Icon name={r.is_active ? "pause" : "play"} size={16} />
                        </IconButton>
                      )}
                      <IconButton
                        label={`${t.common.edit}: ${r.title}`}
                        size={36}
                        onClick={() => setEditing({ item: r })}
                        className="hidden! tb:grid!"
                      >
                        <Icon name="pencil" size={16} />
                      </IconButton>
                      <IconButton
                        label={`${t.common.delete}: ${r.title}`}
                        size={36}
                        onClick={() => setRemoving(r)}
                        className="hover:bg-expense-soft! hover:text-expense-text!"
                      >
                        <Icon name="trash-2" size={16} />
                      </IconButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
          <div className="grid content-start gap-5">
            <Card>
              <p className="text-[13.5px] font-medium text-ink-2">{t.recurring.monthlyTotal}</p>
              <p className="mt-2 flex justify-between text-[14px]">
                <span className="text-ink-2">{t.common.incomes}</span>
                <span className="amount text-income-text">{money(monthlyIncome, currency)}</span>
              </p>
              <p className="mt-1 flex justify-between text-[14px]">
                <span className="text-ink-2">{t.common.expenses}</span>
                <span className="amount text-ink">{money(monthlyExpense, currency)}</span>
              </p>
            </Card>
            <Card className="bg-soft/60!">
              <p className="flex gap-2 text-[13.5px] leading-5 text-heading">
                <Icon name="info" size={17} className="mt-0.5 shrink-0" />
                {t.recurring.howItWorks}
              </p>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <EmptyState
            icon="repeat"
            title={t.recurring.emptyTitle}
            text={t.recurring.emptyText}
            action={
              <Button onClick={() => setEditing({})} disabled={!categories.length}>
                <Icon name="plus" size={18} />
                {t.recurring.add}
              </Button>
            }
          />
        </Card>
      )}

      {editing && <RecurringModal item={editing.item} categories={categories} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        busy={pending && !!removing}
        title={t.recurring.deleteTitle}
        description={
          removing && (
            <>
              <strong className="text-ink">{removing.title}</strong>
              <br />
              {t.recurring.deleteText}
            </>
          )
        }
        onConfirm={() =>
          removing &&
          start(async () => {
            const res = await deleteRecurring(removing.id);
            toast(res.ok ? (res.message ?? t.recurring.deleted) : res.error, res.ok ? "ok" : "error");
            if (res.ok) setRemoving(null);
          })
        }
      />
    </>
  );
}

function RecurringModal({ item, categories, onClose }: { item?: RecurringTransaction; categories: Category[]; onClose: () => void }) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const today = todayISO();
  const [type, setType] = useState<TxType>(item?.type ?? "expense");
  const [v, setV] = useState({
    title: item?.title ?? "",
    amount: item ? amountInput(item.amount) : "",
    category_id: item?.category_id ?? "",
    day_of_month: String(item?.day_of_month ?? Number(today.slice(8, 10))),
    start_date: item?.start_date ?? today,
    end_date: item?.end_date ?? "",
    note: item?.note ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({ ...s, [k]: val }));
  const options = categories.filter((c) => c.type === type);
  const categoryId = options.some((c) => c.id === v.category_id) ? v.category_id : (options[0]?.id ?? "");

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { ...v, type, category_id: categoryId, is_active: item?.is_active ?? true };
    const parsed = recurringSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = item ? await updateRecurring(item.id, input) : await createRecurring(input);
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? t.recurring.saved);
      onClose();
    });
  }

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={item ? t.recurring.editTitle : t.recurring.newTitle}
      width={540}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="rec-form" busy={pending} busyText={t.common.saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id="rec-form" onSubmit={submit} noValidate className="grid gap-4">
        <Segmented
          label={t.common.type}
          block
          value={type}
          onChange={setType}
          options={[
            { value: "expense", label: t.common.expense },
            { value: "income", label: t.common.income },
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t.common.title}
            placeholder="npr. Netflix"
            value={v.title}
            maxLength={80}
            onChange={(e) => set("title")(e.target.value)}
            error={errors.title}
            data-autofocus
          />
          <TextField
            label={t.common.amount}
            inputMode="decimal"
            placeholder="0,00"
            value={v.amount}
            onChange={(e) => set("amount")(e.target.value)}
            error={errors.amount}
            className="amount"
            trailing={<span className="px-3 text-[14px] font-semibold text-ink-2">{CURRENCIES[currency].symbol}</span>}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label={t.common.category} value={categoryId} onChange={(e) => set("category_id")(e.target.value)} error={errors.category_id}>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select label={t.recurring.frequency} value="monthly" onChange={() => {}}>
            <option value="monthly">{t.recurring.monthly}</option>
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField
            label={t.recurring.dayOfMonth}
            type="number"
            inputMode="numeric"
            min={1}
            max={31}
            value={v.day_of_month}
            onChange={(e) => set("day_of_month")(e.target.value)}
            error={errors.day_of_month}
          />
          <TextField
            label={t.recurring.startDate}
            type="date"
            value={v.start_date}
            onChange={(e) => set("start_date")(e.target.value)}
            error={errors.start_date}
          />
          <TextField
            label={`${t.recurring.endDate} (${t.common.optional})`}
            type="date"
            value={v.end_date}
            min={v.start_date}
            onChange={(e) => set("end_date")(e.target.value)}
            error={errors.end_date}
          />
        </div>
        <p className="-mt-1 text-[12.5px] text-ink-2">{t.recurring.dayHint}</p>
        <TextArea
          label={`${t.common.note} (${t.common.optional})`}
          rows={2}
          maxLength={500}
          value={v.note}
          onChange={(e) => set("note")(e.target.value)}
          error={errors.note}
        />
      </form>
    </Modal>
  );
}
