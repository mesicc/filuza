import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { ThemeSync } from "@/components/layout/ThemeSync";
import { Topbar } from "@/components/layout/Topbar";
import { TxModalProvider } from "@/components/transactions/TxModalProvider";
import { listCategories } from "@/lib/data/categories";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { getAppContext, getUser } from "@/lib/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/utils/dates";

export const metadata: Metadata = { robots: { index: false } };

// Privatni dio uvijek ovisi o sesiji – nikad ga ne prerenderujemo pri buildu.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");
  // Druga linija zaštite (prva je middleware, treća RLS u bazi).
  const user = await getUser();
  if (!user) redirect("/login");

  // Dospjele ponavljajuće stavke se evidentiraju pri otvaranju aplikacije –
  // bez cron servisa; jedinstveni indeks u bazi sprječava duplikate.
  // Sve tri stvari idu paralelno (jedan mrežni krug do baze umjesto tri).
  const supabase = await createClient();
  const [{ error }, ctx, categories] = await Promise.all([
    supabase.rpc("process_due_recurring", { p_today: todayISO() }),
    getAppContext(),
    listCategories(),
  ]);
  if (error) console.error("[filuza] process_due_recurring", error);

  return (
    <I18nProvider locale={ctx.locale} currency={ctx.currency}>
      <ThemeSync theme={ctx.theme} />
      <TxModalProvider categories={categories}>
        <div className="flex min-h-dvh bg-bg">
          <Sidebar name={ctx.fullName} email={ctx.email} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar name={ctx.fullName} email={ctx.email} />
            <MobileNav name={ctx.fullName} email={ctx.email} />
            <main id="main" className="mx-auto w-full max-w-[1320px] flex-1 pt-5 pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(7rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] tb:px-6 tb:pt-7 tb:pb-10 dk:px-10">
              {children}
            </main>
          </div>
        </div>
      </TxModalProvider>
    </I18nProvider>
  );
}
