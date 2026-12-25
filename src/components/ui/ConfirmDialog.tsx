"use client";

import type { ReactNode } from "react";
import { useT } from "@/lib/i18n/I18nProvider";
import { Icon } from "@/lib/icons";
import { Button } from "./Button";
import { Modal } from "./Modal";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  tone?: "danger" | "primary";
  /** Dodatni sadržaj (npr. izbor kategorije za premještanje). */
  children?: ReactNode;
}

/** Potvrda prije nepovratne radnje (brisanje). Fokus ide na „Otkaži“. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  busy,
  tone = "danger",
  children,
}: Props) {
  const t = useT();
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      width={440}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy} data-autofocus>
            {t.common.cancel}
          </Button>
          <Button variant={tone} onClick={onConfirm} busy={busy} busyText={t.common.deleting}>
            {confirmLabel ?? t.common.delete}
          </Button>
        </>
      }
    >
      <div className="flex gap-3.5">
        {tone === "danger" && (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-expense-soft text-expense-text">
            <Icon name="triangle-alert" size={20} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          {description && <p className="text-[14.5px] leading-[22px] text-ink-2">{description}</p>}
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
    </Modal>
  );
}
