"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { resetBalance, setBalance } from "@/lib/actions/balance";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { todayISO } from "@/lib/utils/dates";
import { CURRENCIES, amountInput } from "@/lib/utils/format";
import { balanceSchema } from "@/lib/validations/balance";
import { fieldErrors } from "@/lib/validations/common";

/**
 * Olovka na kartici „Trenutno stanje“: korisnik upiše koliko stvarno ima,
 * a Filuza od tog dana dalje dodaje prihode i oduzima rashode.
 */
export function BalanceEditor({
  current,
  anchor,
}: {
  /** Stanje koje se trenutno prikazuje (predloženi iznos). */
  current: number;
  anchor: { amount: number; on: string } | null;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton label={t.balance.edit} size={36} onClick={() => setOpen(true)} className="size-8! tb:size-9!">
        <Icon name="pencil" size={16} />
      </IconButton>
      {open && <BalanceModal current={current} anchor={anchor} onClose={() => setOpen(false)} />}
    </>
  );
}

function BalanceModal({
  current,
  anchor,
  onClose,
}: {
  current: number;
  anchor: { amount: number; on: string } | null;
  onClose: () => void;
}) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  const today = todayISO();
  const [amount, setAmount] = useState(amountInput(current).replace("-", "−"));
  const [on, setOn] = useState(today);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = { amount, on };
    const parsed = balanceSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    if (on > today) return setErrors({ on: t.balance.futureDate });
    setErrors({});
    start(async () => {
      const res = await setBalance(input);
      if (!res.ok) {
        if (res.fieldErrors) setErrors(res.fieldErrors);
        toast(res.error, "error");
        return;
      }
      toast(res.message ?? t.balance.saved);
      onClose();
    });
  }

  function reset() {
    start(async () => {
      const res = await resetBalance();
      toast(res.ok ? (res.message ?? t.balance.resetDone) : res.error, res.ok ? "ok" : "error");
      if (res.ok) onClose();
    });
  }

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={t.balance.title}
      width={460}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form="balance-form" busy={pending} busyText={t.common.saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id="balance-form" onSubmit={submit} noValidate className="grid gap-4">
        <p className="text-[14px] leading-6 text-ink-2">{t.balance.intro}</p>
        <TextField
          label={t.balance.amount}
          inputMode="text"
          autoComplete="off"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.amount}
          className="amount"
          trailing={<span className="px-3 text-[14px] font-semibold text-ink-2">{CURRENCIES[currency].symbol}</span>}
          below={<p className="mt-1.5 text-[12.5px] text-ink-2">{t.balance.minusHint}</p>}
          data-autofocus
        />
        <TextField
          label={t.balance.on}
          type="date"
          value={on}
          min="1970-01-01"
          max={today}
          onChange={(e) => setOn(e.target.value)}
          error={errors.on}
          below={<p className="mt-1.5 text-[12.5px] text-ink-2">{t.balance.onHint}</p>}
        />
        {anchor && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-dashed border-border px-4 py-3">
            <p className="min-w-0 flex-1 text-[13px] text-ink-2">{t.balance.resetHint}</p>
            <Button size="sm" variant="secondary" onClick={reset} disabled={pending}>
              <Icon name="refresh-cw" size={15} />
              {t.balance.reset}
            </Button>
          </div>
        )}
      </form>
    </Modal>
  );
}
