"use client";

import { useState, useTransition } from "react";
import { IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconTile } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { deleteTransaction } from "@/lib/actions/transactions";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils/cn";
import { fmtDate } from "@/lib/utils/dates";
import { signedMoney } from "@/lib/utils/format";
import type { TransactionWithCategory } from "@/types/database";
import { useTxModal } from "./TxModalProvider";

/**
 * Lista transakcija: tabela na desktopu, kartice na mobitelu.
 * Uređivanje otvara zajednički modal (na mobitelu dodirom na red); brisanje traži potvrdu.
 */
export function TransactionList({ rows, compact }: { rows: TransactionWithCategory[]; compact?: boolean }) {
  const { t, currency } = useI18n();
  const toast = useToast();
  const { open } = useTxModal();
  const [toDelete, setToDelete] = useState<TransactionWithCategory | null>(null);
  const [pending, start] = useTransition();

  function confirmDelete() {
    if (!toDelete) return;
    start(async () => {
      const res = await deleteTransaction(toDelete.id);
      toast(res.ok ? (res.message ?? t.transactions.deleted) : res.error, res.ok ? "ok" : "error");
      if (res.ok) setToDelete(null);
    });
  }

  const actions = (r: TransactionWithCategory) => (
    <div className="flex shrink-0 items-center">
      <IconButton label={`${t.common.edit}: ${r.title}`} size={36} onClick={() => open({ tx: r })}>
        <Icon name="pencil" size={16} />
      </IconButton>
      <IconButton
        label={`${t.common.delete}: ${r.title}`}
        size={36}
        onClick={() => setToDelete(r)}
        className="hover:bg-expense-soft! hover:text-expense-text!"
      >
        <Icon name="trash-2" size={16} />
      </IconButton>
    </div>
  );

  return (
    <>
      {/* Mobitel i kompaktni prikaz: kartice */}
      <ul className={cn("divide-y divide-divider", !compact && "md:hidden")}>
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-1">
            {/* Dodir na red otvara uređivanje; tako naziv i iznos imaju mjesta i na iPhoneu. */}
            <button
              type="button"
              onClick={() => open({ tx: r })}
              aria-label={`${t.common.edit}: ${r.title}`}
              className="-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-control px-2 py-3 text-left transition-colors active:bg-bg"
            >
              <IconTile icon={r.category?.icon ?? "circle-ellipsis"} color={r.category?.color ?? "#94A3B8"} size={40} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[14.5px] font-semibold text-ink">
                  <span className="truncate">{r.title}</span>
                  {r.recurring_id && <Icon name="repeat" size={13} className="shrink-0 text-ink-2" aria-label={t.transactions.recurringBadge} />}
                </span>
                <span className="block truncate text-[12.5px] text-ink-2">
                  {r.category?.name} · {fmtDate(r.occurred_on)}
                </span>
              </span>
              <span className={cn("amount shrink-0 text-[14.5px]", r.type === "income" ? "text-income-text" : "text-ink")}>
                {signedMoney(r.amount, r.type, currency)}
              </span>
            </button>
            {!compact && (
              <IconButton
                label={`${t.common.delete}: ${r.title}`}
                size={36}
                onClick={() => setToDelete(r)}
                className="shrink-0 hover:bg-expense-soft! hover:text-expense-text!"
              >
                <Icon name="trash-2" size={16} />
              </IconButton>
            )}
          </li>
        ))}
      </ul>

      {/* Desktop: tabela */}
      {!compact && (
        <div className="hidden md:block">
          <table className="w-full text-left text-[14px]">
            <thead>
              <tr className="border-b border-divider text-[12.5px] text-ink-2">
                <th className="py-2.5 pr-3 font-medium">{t.common.title}</th>
                <th className="px-3 py-2.5 font-medium">{t.common.category}</th>
                <th className="px-3 py-2.5 font-medium">{t.common.date}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t.common.amount}</th>
                <th className="py-2.5 pl-3 text-right font-medium">
                  <span className="sr-only">{t.common.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {rows.map((r) => (
                <tr key={r.id} className="group transition-colors hover:bg-bg/60">
                  <td className="max-w-[320px] py-2.5 pr-3">
                    <p className="flex items-center gap-1.5 font-semibold text-ink">
                      <span className="truncate">{r.title}</span>
                      {r.recurring_id && (
                        <span title={t.transactions.recurringBadge} className="shrink-0 text-ink-2">
                          <Icon name="repeat" size={13} aria-label={t.transactions.recurringBadge} />
                        </span>
                      )}
                    </p>
                    {r.note && <p className="truncate text-[12.5px] text-ink-2">{r.note}</p>}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <IconTile icon={r.category?.icon ?? "circle-ellipsis"} color={r.category?.color ?? "#94A3B8"} size={28} />
                      <span className="truncate text-ink">{r.category?.name}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-ink-2 tnum">{fmtDate(r.occurred_on)}</td>
                  <td className={cn("amount px-3 py-2.5 text-right", r.type === "income" ? "text-income-text" : "text-ink")}>
                    {signedMoney(r.amount, r.type, currency)}
                  </td>
                  <td className="py-1.5 pl-3">
                    <div className="flex justify-end">{actions(r)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        busy={pending}
        title={t.transactions.deleteTitle}
        description={
          toDelete && (
            <>
              <strong className="text-ink">
                {toDelete.title} ({signedMoney(toDelete.amount, toDelete.type, currency)}, {fmtDate(toDelete.occurred_on)})
              </strong>
              <br />
              {t.transactions.deleteText}
            </>
          )
        }
      />
    </>
  );
}
