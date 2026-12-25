"use client";

import { Button, type ButtonProps } from "@/components/ui/Button";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import type { TxType } from "@/types/database";
import { useTxModal } from "./TxModalProvider";

/** Dugme koje otvara zajednički modal za novu transakciju (za Server Components). */
export function AddTransactionButton({ txType, label, ...rest }: Omit<ButtonProps, "onClick" | "type"> & { txType?: TxType; label?: string }) {
  const { open } = useTxModal();
  const t = useT();
  return (
    <Button onClick={() => open({ type: txType })} {...rest}>
      <Icon name="plus" size={18} />
      {label ?? t.transactions.add}
    </Button>
  );
}
