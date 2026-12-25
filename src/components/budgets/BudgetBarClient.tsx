"use client";

import { BudgetBar } from "@/components/dashboard/BudgetSummary";
import type { BudgetProgress } from "@/lib/data/budgets";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function BudgetBarClient({ p, label, size }: { p: BudgetProgress; label: string; size?: "md" | "lg" }) {
  const { t, currency } = useI18n();
  return <BudgetBar p={p} label={label} t={t} currency={currency} size={size} />;
}
