import type { Metadata } from "next";
import { CategoryManager } from "@/components/categories/CategoryManager";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCategoryUsage, listCategories } from "@/lib/data/categories";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";

export const metadata: Metadata = { title: "Kategorije" };

export default async function CategoriesPage() {
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const [categories, usage] = await Promise.all([listCategories(), getCategoryUsage()]);
  return (
    <>
      <PageHeader title={t.categories.title} subtitle={t.categories.subtitle} />
      <CategoryManager categories={categories} usage={usage} />
    </>
  );
}
