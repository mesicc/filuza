/** ISO datum `YYYY-MM-DD` (kolona `date` u bazi). */
export type ISODate = string;

/** Vremenska zona za „danas“ (dospijeća, zadani datum u formi). */
export const APP_TIME_ZONE = "Europe/Sarajevo";

export const MONTHS = [
  "Januar",
  "Februar",
  "Mart",
  "April",
  "Maj",
  "Juni",
  "Juli",
  "August",
  "Septembar",
  "Oktobar",
  "Novembar",
  "Decembar",
] as const;

export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"] as const;

export const DAYS = ["Nedjelja", "Ponedjeljak", "Utorak", "Srijeda", "Četvrtak", "Petak", "Subota"] as const;
export const DAYS_SHORT = ["Ned", "Pon", "Uto", "Sri", "Čet", "Pet", "Sub"] as const;

const pad = (n: number) => String(n).padStart(2, "0");
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parts(iso: ISODate): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

/** Postoji li takav dan u kalendaru (`2026-02-30` → false). */
export function isValidISODate(iso: string): boolean {
  if (!ISO_RE.test(iso)) return false;
  const { y, m, d } = parts(iso);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Lokalni Date u podne – izbjegava pomjeranje dana zbog vremenskih zona i ljetnog računanja. */
export function toDate(iso: ISODate): Date {
  const { y, m, d } = parts(iso);
  return new Date(y, m - 1, d, 12);
}

export function toISO(date: Date): ISODate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Današnji datum u zoni aplikacije (radi isto na serveru u UTC-u i u pregledniku). */
export function todayISO(timeZone: string = APP_TIME_ZONE): ISODate {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** `06.11.2026` */
export function fmtDate(iso: ISODate | null | undefined): string {
  if (!iso) return "";
  const { y, m, d } = parts(iso.slice(0, 10));
  return `${pad(d)}.${pad(m)}.${y}`;
}

/** `Petak, 06.11.2026` */
export function fmtDateLong(iso: ISODate): string {
  return `${DAYS[toDate(iso).getDay()]}, ${fmtDate(iso)}`;
}

/** `Novembar 2026` */
export function fmtMonth(iso: ISODate): string {
  const { y, m } = parts(iso.length === 7 ? `${iso}-01` : iso);
  return `${MONTHS[m - 1]} ${y}`;
}

/** `Nov 2026` */
export function fmtMonthShort(iso: ISODate): string {
  const { y, m } = parts(iso.length === 7 ? `${iso}-01` : iso);
  return `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`;
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = toDate(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function addMonths(iso: ISODate, n: number): ISODate {
  const { y, m, d } = parts(iso);
  const first = new Date(y, m - 1 + n, 1, 12);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(d, last));
  return toISO(first);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate();
}

/** Broj dana u rasponu (oba uključena). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000) + 1;
}

/** `2026-11` */
export function monthKey(iso: ISODate): string {
  return iso.slice(0, 7);
}

export function monthStart(ym: string): ISODate {
  return `${ym}-01`;
}

export function monthEnd(ym: string): ISODate {
  const { y, m } = parts(`${ym}-01`);
  return `${ym}-${pad(daysInMonth(y, m))}`;
}

export function shiftMonth(ym: string, n: number): string {
  return monthKey(addMonths(`${ym}-01`, n));
}

/** Mjeseci od `from` do `to` (oba `YYYY-MM`, uključivo), od najnovijeg. */
export function monthOptions(from: string, to: string): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  let cur = to;
  while (cur >= from) {
    out.push({ value: cur, label: fmtMonth(cur) });
    cur = shiftMonth(cur, -1);
  }
  return out;
}

/** Prva godina koja se nudi u izborima mjeseca/godine; nove godine se dodaju same. */
export const FIRST_YEAR = 2025;
