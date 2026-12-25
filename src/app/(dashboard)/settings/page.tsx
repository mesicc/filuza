import type { Metadata } from "next";
import { SettingsForms } from "@/components/settings/SettingsForms";
import { PageHeader } from "@/components/ui/PageHeader";
import { hasAnyTransaction } from "@/lib/data/stats";
import { getDictionary } from "@/lib/i18n";
import { getAppContext } from "@/lib/session";

export const metadata: Metadata = { title: "Postavke" };

export default async function SettingsPage() {
  const ctx = await getAppContext();
  const t = getDictionary(ctx.locale);
  const hasData = await hasAnyTransaction();
  return (
    <>
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />
      <SettingsForms
        fullName={ctx.fullName}
        email={ctx.email}
        currency={ctx.currency}
        locale={ctx.locale}
        theme={ctx.theme}
        hasData={hasData}
      />
    </>
  );
}
