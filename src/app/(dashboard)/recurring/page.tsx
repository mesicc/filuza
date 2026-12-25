import type { Metadata } from "next";
import { RecurringManager } from "@/components/recurring/RecurringManager";
import { PageHeader } from "@/components/ui/PageHeader";
import { listCategories } from "@/lib/data/categories";
import { listRecurring } from "@/lib/data/recurring";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";

export const metadata: Metadata = { title: "Ponavljajući troškovi" };

export default async function RecurringPage() {
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const [items, categories] = await Promise.all([listRecurring(), listCategories()]);
  return (
    <>
      <PageHeader title={t.recurring.title} subtitle={t.recurring.subtitle} />
      <RecurringManager items={items} categories={categories} />
    </>
  );
}
