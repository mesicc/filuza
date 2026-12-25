"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Select, TextArea, TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { createTransaction, updateTransaction } from "@/lib/actions/transactions";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { todayISO } from "@/lib/utils/dates";
import { CURRENCIES, amountInput } from "@/lib/utils/format";
import { fieldErrors } from "@/lib/validations/common";
import { transactionSchema } from "@/lib/validations/transaction";
import type { Category, Transaction, TxType } from "@/types/database";

interface Props {
  categories: Category[];
  tx?: Transaction;
  initialType?: TxType;
  onClose: () => void;
}

export function TransactionModal({ categories, tx, initialType, onClose }: Props) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [type, setType] = useState<TxType>(tx?.type ?? initialType ?? "expense");
  const [amount, setAmount] = useState(tx ? amountInput(tx.amount) : "");
  const [title, setTitle] = useState(tx?.title ?? "");
  const [categoryId, setCategoryId] = useState(tx?.category_id ?? "");
  const [date, setDate] = useState(tx?.occurred_on ?? todayISO());
  const [note, setNote] = useState(tx?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const options = useMemo(() => categories.filter((c) => c.type === type), [categories, type]);
  const selected = options.some((c) => c.id === categoryId) ? categoryId : (options[0]?.id ?? "");

  function changeType(next: TxType) {
    setType(next);
    setCategoryId("");
    setErrors((e) => ({ ...e, category_id: "" }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const input = { type, title, amount, category_id: selected, occurred_on: date, note };
    const parsed = transactionSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    start(async () => {
      const res = tx ? await updateTransaction(tx.id, input) : await createTransaction(input);
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        setFormError(res.error);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? t.transactions.saved);
      onClose();
    });
  }

  const err = (k: string) => errors[k] || undefined;

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={tx ? t.transactions.editTitle : t.transactions.newTitle}
      width={520}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="tx-form" busy={pending} busyText={t.common.saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id="tx-form" onSubmit={submit} noValidate className="grid gap-4">
        <Segmented
          label={t.common.type}
          block
          size="lg"
          value={type}
          onChange={changeType}
          options={[
            { value: "expense", label: t.common.expense },
            { value: "income", label: t.common.income },
          ]}
        />

        <TextField
          label={t.common.amount}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={err("amount")}
          fieldSize="lg"
          className="amount text-[20px]!"
          trailing={<span className="px-3 text-[14px] font-semibold text-ink-2">{CURRENCIES[currency].symbol}</span>}
          data-autofocus
        />

        <TextField
          label={t.common.title}
          placeholder={t.transactions.titlePlaceholder}
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          error={err("title")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {options.length ? (
            <Select
              label={t.common.category}
              value={selected}
              onChange={(e) => setCategoryId(e.target.value)}
              error={err("category_id")}
            >
              {options.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          ) : (
            <div>
              <p className="mb-1.5 text-[13.5px] font-semibold text-ink">{t.common.category}</p>
              <Link href="/categories" onClick={onClose} className="flex h-[46px] items-center gap-2 text-[14px] font-medium text-accent underline">
                <Icon name="plus" size={16} />
                {t.transactions.noCategories}
              </Link>
            </div>
          )}
          <TextField
            label={t.common.date}
            type="date"
            value={date}
            min="1970-01-01"
            max="2100-12-31"
            onChange={(e) => setDate(e.target.value)}
            error={err("occurred_on")}
          />
        </div>

        <TextArea
          label={`${t.common.note} (${t.common.optional})`}
          placeholder={t.transactions.notePlaceholder}
          value={note}
          maxLength={500}
          rows={2}
          onChange={(e) => setNote(e.target.value)}
          error={err("note")}
        />

        {formError && !Object.keys(errors).length && (
          <p role="alert" className="rounded-control bg-expense-soft px-3 py-2.5 text-[14px] font-medium text-expense-strong">
            {formError}
          </p>
        )}
      </form>
    </Modal>
  );
}
