import "server-only";
import { createClient } from "@/lib/supabase/server";
import { toNum } from "@/lib/utils/format";
import type { ISODate } from "@/lib/utils/dates";
import type { TxType } from "@/types/database";

export interface PeriodSummary {
  income: number;
  expense: number;
  net: number;
  /** 0–100 ili null kad nema prihoda. */
  savingsRate: number | null;
  txCount: number;
  expenseCount: number;
  maxExpense: { amount: number; title: string; date: string } | null;
}

/** Zbirovi za period – računa ih baza (NUMERIC), ne JavaScript. */
export async function getPeriodSummary(from: ISODate, to: ISODate): Promise<PeriodSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("period_summary", { p_from: from, p_to: to });
  if (error) throw error;
  const r = data?.[0];
  const income = toNum(r?.income);
  const expense = toNum(r?.expense);
  return {
    income,
    expense,
    net: income - expense,
    savingsRate: income > 0 ? ((income - expense) / income) * 100 : null,
    txCount: toNum(r?.tx_count),
    expenseCount: toNum(r?.expense_count),
    maxExpense:
      r?.max_expense != null
        ? { amount: toNum(r.max_expense), title: r.max_expense_title ?? "", date: r.max_expense_date ?? "" }
        : null,
  };
}

export async function getBalanceUntil(to: ISODate): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("balance_until", { p_to: to });
  if (error) throw error;
  return toNum(data);
}

export interface BalanceAnchor {
  amount: number;
  on: ISODate;
}

/** Ručno upisano stanje ili `null` kad se stanje računa automatski. */
export async function getBalanceAnchor(): Promise<BalanceAnchor | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_settings")
    .select("balance_anchor, balance_anchor_on")
    .maybeSingle();
  if (error) throw error;
  if (data?.balance_anchor == null || !data.balance_anchor_on) return null;
  return { amount: toNum(data.balance_anchor), on: data.balance_anchor_on };
}

export interface SeriesPoint {
  /** `YYYY-MM-01` za mjesece, `YYYY-MM-DD` za dane. */
  date: string;
  income: number;
  expense: number;
}

export async function getMonthlyTotals(from: ISODate, to: ISODate): Promise<SeriesPoint[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("monthly_totals", { p_from: from, p_to: to });
  if (error) throw error;
  return (data ?? []).map((r) => ({ date: r.month.slice(0, 10), income: toNum(r.income), expense: toNum(r.expense) }));
}

export async function getDailyTotals(from: ISODate, to: ISODate): Promise<SeriesPoint[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("daily_totals", { p_from: from, p_to: to });
  if (error) throw error;
  return (data ?? []).map((r) => ({ date: r.day.slice(0, 10), income: toNum(r.income), expense: toNum(r.expense) }));
}

export interface CategoryTotal {
  id: string;
  name: string;
  icon: string;
  color: string;
  total: number;
  count: number;
}

export async function getCategoryTotals(from: ISODate, to: ISODate, type: TxType = "expense"): Promise<CategoryTotal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("category_totals", { p_from: from, p_to: to, p_type: type });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.category_id,
    name: r.name,
    icon: r.icon,
    color: r.color,
    total: toNum(r.total),
    count: toNum(r.tx_count),
  }));
}

/** Ima li korisnik ijednu transakciju (za prazno stanje). */
export async function hasAnyTransaction(): Promise<boolean> {
  const supabase = await createClient();
  const { count, error } = await supabase.from("transactions").select("id", { count: "exact", head: true });
  if (error) throw error;
  return (count ?? 0) > 0;
}
