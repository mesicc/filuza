import type { Dictionary } from "@/lib/i18n";

export interface NavItem {
  href: string;
  icon: string;
  label: (t: Dictionary) => string;
}

export const NAV: NavItem[] = [
  { href: "/dashboard", icon: "layout-dashboard", label: (t) => t.nav.dashboard },
  { href: "/transactions", icon: "arrow-left-right", label: (t) => t.nav.transactions },
  { href: "/categories", icon: "tags", label: (t) => t.nav.categories },
  { href: "/budgets", icon: "piggy-bank", label: (t) => t.nav.budgets },
  { href: "/recurring", icon: "repeat", label: (t) => t.nav.recurring },
  { href: "/debts", icon: "hand-coins", label: (t) => t.nav.debts },
  { href: "/analytics", icon: "chart-column", label: (t) => t.nav.analytics },
  { href: "/settings", icon: "settings", label: (t) => t.nav.settings },
];

export const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
