import type { Metadata } from "next";
import { DebtManager } from "@/components/debts/DebtManager";
import { PageHeader } from "@/components/ui/PageHeader";
import { listDebts } from "@/lib/data/debts";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";

export const metadata: Metadata = { title: "Dugovi" };

export default async function DebtsPage() {
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const debts = await listDebts();
  return (
    <>
      <PageHeader title={t.debts.title} subtitle={t.debts.subtitle} />
      <DebtManager debts={debts} />
    </>
  );
}
