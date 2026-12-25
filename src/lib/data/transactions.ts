import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isValidISODate } from "@/lib/utils/dates";
import { toNum } from "@/lib/utils/format";
import type { TransactionWithCategory, TxType } from "@/types/database";

export const PAGE_SIZE = 20;

export type TxSort = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";
export const TX_SORTS: TxSort[] = ["date_desc", "date_asc", "amount_desc", "amount_asc"];

export interface TxFilters {
  q: string;
  type: TxType | "all";
  category: string;
  from: string;
  to: string;
  sort: TxSort;
  page: number;
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const UUID_RE = /^[0-9a-f-]{36}$/i;

/** Filteri iz URL-a (`?q=&type=&category=&from=&to=&sort=&page=`), uvijek validirani. */
export function parseTxFilters(sp: Params): TxFilters {
  const type = one(sp.type);
  const sort = one(sp.sort) as TxSort;
  const from = one(sp.from);
  const to = one(sp.to);
  const category = one(sp.category);
  return {
    q: one(sp.q).trim().slice(0, 80),
    type: type === "income" || type === "expense" ? type : "all",
    category: UUID_RE.test(category) ? category : "",
    from: isValidISODate(from) ? from : "",
    to: isValidISODate(to) ? to : "",
    sort: TX_SORTS.includes(sort) ? sort : "date_desc",
    page: Math.max(1, Math.min(10_000, Number.parseInt(one(sp.page), 10) || 1)),
  };
}

const SELECT = "*, category:categories!transactions_category_fk(id, name, icon, color)";

function normalize(rows: unknown[]): TransactionWithCategory[] {
  return (rows as TransactionWithCategory[]).map((r) => ({ ...r, amount: toNum(r.amount) }));
}

/** Escape za PostgREST `ilike` i `or` filtere. */
const likeValue = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`).replace(/[,()"]/g, " ");

export async function listTransactions(f: TxFilters): Promise<{ rows: TransactionWithCategory[]; total: number }> {
  const supabase = await createClient();
  let q = supabase.from("transactions").select(SELECT, { count: "exact" });
  if (f.type !== "all") q = q.eq("type", f.type);
  if (f.category) q = q.eq("category_id", f.category);
  if (f.from) q = q.gte("occurred_on", f.from);
  if (f.to) q = q.lte("occurred_on", f.to);
  if (f.q) {
    const v = likeValue(f.q);
    q = q.or(`title.ilike.%${v}%,note.ilike.%${v}%`);
  }
  const [col, dir] = f.sort.startsWith("date") ? ["occurred_on", f.sort.endsWith("asc")] : ["amount", f.sort.endsWith("asc")];
  q = q.order(col as "occurred_on" | "amount", { ascending: dir as boolean });
  q = q.order("created_at", { ascending: dir as boolean });
  const start = (f.page - 1) * PAGE_SIZE;
  const { data, error, count } = await q.range(start, start + PAGE_SIZE - 1);
  if (error) {
    // Stranica iza kraja (npr. nakon brisanja) – PostgREST vraća 416.
    if (error.code === "PGRST103") return { rows: [], total: count ?? 0 };
    throw error;
  }
  return { rows: normalize(data ?? []), total: count ?? 0 };
}

export async function recentTransactions(limit = 10): Promise<TransactionWithCategory[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(SELECT)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return normalize(data ?? []);
}
