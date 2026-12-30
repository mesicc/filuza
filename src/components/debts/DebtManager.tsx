"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextArea, TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { SectionTitle } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { createDebt, deleteDebt, settleDebt, updateDebt } from "@/lib/actions/debts";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { fmtDate, todayISO } from "@/lib/utils/dates";
import { CURRENCIES, amountInput, money } from "@/lib/utils/format";
import { fieldErrors } from "@/lib/validations/common";
import { debtSchema } from "@/lib/validations/debt";
import type { Debt, DebtKind } from "@/types/database";

type Editing = { kind: DebtKind; debt?: Debt };

export function DebtManager({ debts }: { debts: Debt[] }) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<Debt | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const open = (k: DebtKind) => debts.filter((d) => d.kind === k && !d.settled_on);
  const settled = (k: DebtKind) => debts.filter((d) => d.kind === k && d.settled_on);
  const sum = (list: Debt[]) => Math.round(list.reduce((s, d) => s + d.amount, 0) * 100) / 100;
  const recv = sum(open("receivable"));
  const pay = sum(open("payable"));
  const net = Math.round((recv - pay) * 100) / 100;

  function settle(d: Debt, value: boolean) {
    setBusyId(d.id);
    start(async () => {
      const res = await settleDebt(d.id, value);
      toast(res.ok ? (res.message ?? t.debts.saved) : res.error, res.ok ? "ok" : "error");
      setBusyId(null);
    });
  }

  const row = (d: Debt) => {
    const today = todayISO();
    const overdue = !d.settled_on && d.due_on && d.due_on < today;
    const isRecv = d.kind === "receivable";
    const amountTone = d.settled_on ? "text-ink-2" : isRecv ? "text-income-text" : "text-expense-text";
    return (
      <li key={d.id} className="flex items-start gap-1 py-3 first:pt-0 last:pb-0">
        {/* Dodir na unos otvara uređivanje (na mobitelu nema olovke, pa ime ima mjesta). */}
        <button
          type="button"
          onClick={() => setEditing({ kind: d.kind, debt: d })}
          aria-label={`${t.common.edit}: ${d.person}`}
          className="-m-1.5 flex min-w-0 flex-1 items-start gap-3 rounded-control p-1.5 text-left transition-colors active:bg-bg tb:pointer-events-none"
        >
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-[12px]",
              d.settled_on ? "bg-soft text-ink-2" : isRecv ? "bg-income-soft text-income-text" : "bg-expense-soft text-expense-text",
            )}
          >
            <Icon name={d.settled_on ? "circle-check" : isRecv ? "arrow-down-left" : "arrow-up-right"} size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-3">
              <span className={cn("truncate text-[15px] font-semibold text-ink", d.settled_on && "text-ink-2 line-through")}>{d.person}</span>
              <span className={cn("amount hidden shrink-0 text-[15.5px] tb:inline", amountTone)}>{money(d.amount, currency)}</span>
            </span>
            <span className={cn("amount block text-[15px] tb:hidden", amountTone)}>{money(d.amount, currency)}</span>
            <span className="mt-0.5 flex flex-wrap gap-x-2 text-[12.5px] text-ink-2">
              <span>{fmtDate(d.incurred_on)}</span>
              {d.settled_on ? (
                <span>
                  · {t.debts.settledOn} {fmtDate(d.settled_on)}
                </span>
              ) : d.due_on ? (
                <span className={cn(overdue && "font-semibold text-expense-text")}>
                  · {overdue ? t.debts.overdue : t.debts.due}: {fmtDate(d.due_on)}
                </span>
              ) : null}
            </span>
            {d.note && <span className="mt-1 block text-[13px] leading-5 text-ink-2">{d.note}</span>}
          </span>
        </button>
        <div className="flex shrink-0">
          {d.settled_on ? (
            <IconButton label={`${t.debts.reopen}: ${d.person}`} size={36} disabled={busyId === d.id} onClick={() => settle(d, false)}>
              <Icon name="undo-2" size={16} />
            </IconButton>
          ) : (
            <IconButton
              label={`${t.debts.settleLabel}: ${d.person}`}
              size={36}
              disabled={busyId === d.id}
              onClick={() => settle(d, true)}
              className="hover:bg-income-soft! hover:text-income-text!"
            >
              <Icon name="check" size={16} />
            </IconButton>
          )}
          <IconButton
            label={`${t.common.edit}: ${d.person}`}
            size={36}
            onClick={() => setEditing({ kind: d.kind, debt: d })}
            className="hidden! tb:grid!"
          >
            <Icon name="pencil" size={16} />
          </IconButton>
          <IconButton
            label={`${t.common.delete}: ${d.person}`}
            size={36}
            onClick={() => setRemoving(d)}
            className="hover:bg-expense-soft! hover:text-expense-text!"
          >
            <Icon name="trash-2" size={16} />
          </IconButton>
        </div>
      </li>
    );
  };

  const section = (k: DebtKind) => {
    const isRecv = k === "receivable";
    const list = open(k);
    const done = settled(k);
    return (
      <Card>
        <SectionTitle
          stack
          title={isRecv ? t.debts.receivables : t.debts.payables}
          subtitle={`${isRecv ? t.debts.receivablesHint : t.debts.payablesHint} · ${money(isRecv ? recv : pay, currency)} ${t.debts.open}`}
          right={
            <Button size="sm" variant={isRecv ? "primary" : "secondary"} onClick={() => setEditing({ kind: k })}>
              <Icon name="plus" size={16} />
              {isRecv ? t.debts.addReceivable : t.debts.addPayable}
            </Button>
          }
        />
        {list.length ? (
          <ul className="divide-y divide-border">{list.map(row)}</ul>
        ) : (
          <EmptyState compact icon={isRecv ? "hand-coins" : "landmark"} title={isRecv ? t.debts.emptyReceivables : t.debts.emptyPayables} />
        )}
        {done.length > 0 && (
          <details className="group mt-4 border-t border-border pt-3">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink">
              <Icon name="chevron-right" size={16} className="transition-transform group-open:rotate-90" />
              {t.debts.showSettled} ({done.length})
            </summary>
            <ul className="mt-3 divide-y divide-border">{done.map(row)}</ul>
          </details>
        )}
      </Card>
    );
  };

  return (
    <div className="grid gap-5">
      <section aria-label={t.debts.title} className="grid grid-cols-3 gap-2.5 tb:gap-4">
        <Summary label={t.debts.owedToYou} value={money(recv, currency)} tone="income" icon="arrow-down-left" />
        <Summary label={t.debts.youOwe} value={money(pay, currency)} tone="expense" icon="arrow-up-right" />
        <Summary label={t.debts.net} value={money(net, currency)} tone={net < 0 ? "expense" : "neutral"} icon="scale" />
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {section("receivable")}
        {section("payable")}
      </div>

      {editing && <DebtModal kind={editing.kind} debt={editing.debt} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        busy={pending && !busyId}
        title={t.debts.deleteTitle}
        description={t.debts.deleteText}
        onConfirm={() =>
          removing &&
          start(async () => {
            const res = await deleteDebt(removing.id);
            toast(res.ok ? (res.message ?? t.debts.deleted) : res.error, res.ok ? "ok" : "error");
            if (res.ok) setRemoving(null);
          })
        }
      />
    </div>
  );
}

function Summary({ label, value, tone, icon }: { label: string; value: string; tone: "income" | "expense" | "neutral"; icon: string }) {
  return (
    // Mobitel: tri male kartice u jednom redu (bez ikone); od tableta s ikonom.
    <Card className="flex min-w-0 items-center gap-3.5 px-3! py-3.5! tb:p-5!">
      <span
        className={cn(
          "hidden size-10 shrink-0 place-items-center rounded-[12px] tb:grid",
          tone === "income" ? "bg-income-soft text-income-text" : tone === "expense" ? "bg-expense-soft text-expense-text" : "bg-soft text-accent",
        )}
      >
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[12px] font-medium text-ink-2 tb:text-[13px]">{label}</p>
        <p
          className={cn(
            "amount truncate text-[15px] leading-6 tb:text-[20px] tb:leading-7",
            tone === "income" ? "text-income-text" : tone === "expense" ? "text-expense-text" : "text-ink",
          )}
        >
          {value}
        </p>
      </div>
    </Card>
  );
}

function DebtModal({ kind, debt, onClose }: { kind: DebtKind; debt?: Debt; onClose: () => void }) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const isRecv = kind === "receivable";
  const [person, setPerson] = useState(debt?.person ?? "");
  const [amount, setAmount] = useState(debt ? amountInput(debt.amount) : "");
  const [incurredOn, setIncurredOn] = useState(debt?.incurred_on ?? todayISO());
  const [dueOn, setDueOn] = useState(debt?.due_on ?? "");
  const [note, setNote] = useState(debt?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { kind, person, amount, incurred_on: incurredOn, due_on: dueOn || null, note };
    const parsed = debtSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    start(async () => {
      const res = debt ? await updateDebt(debt.id, input) : await createDebt(input);
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? t.debts.saved);
      onClose();
    });
  }

  const title = debt
    ? isRecv
      ? t.debts.editReceivable
      : t.debts.editPayable
    : isRecv
      ? t.debts.newReceivable
      : t.debts.newPayable;

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={title}
      width={480}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="debt-form" busy={pending} busyText={t.common.saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id="debt-form" onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          label={isRecv ? t.debts.personReceivable : t.debts.personPayable}
          placeholder={t.debts.personPlaceholder}
          autoComplete="off"
          maxLength={80}
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          error={errors.person}
          data-autofocus
        />
        <TextField
          label={t.common.amount}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
          className="amount"
          trailing={<span className="px-3 text-[14px] font-semibold text-ink-2">{CURRENCIES[currency].symbol}</span>}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t.debts.incurredOn}
            type="date"
            value={incurredOn}
            min="1970-01-01"
            max="2100-12-31"
            onChange={(e) => setIncurredOn(e.target.value)}
            error={errors.incurred_on}
          />
          <TextField
            label={`${t.debts.dueOn} (${t.common.optional})`}
            type="date"
            value={dueOn}
            min="1970-01-01"
            max="2100-12-31"
            onChange={(e) => setDueOn(e.target.value)}
            error={errors.due_on}
          />
        </div>
        <TextArea
          label={`${t.common.note} (${t.common.optional})`}
          placeholder={t.debts.notePlaceholder}
          value={note}
          maxLength={500}
          rows={2}
          onChange={(e) => setNote(e.target.value)}
          error={errors.note}
        />
      </form>
    </Modal>
  );
}
