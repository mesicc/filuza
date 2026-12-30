import type { ReactNode } from "react";

/** Naslov stranice s podnaslovom i akcijama desno. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-display text-[26px] leading-[1.15] font-bold tracking-[-0.022em] text-heading tb:text-[30px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-[14.5px] text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** Naslov sekcije unutar kartice. */
export function SectionTitle({
  title,
  subtitle,
  right,
  stack,
}: {
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
  /** Za veće dugme desno: kad naslov i dugme ne stanu u red (npr. iPhone), dugme prelazi ispod naslova. */
  stack?: boolean;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className={stack ? "min-w-[min(100%,13rem)] flex-1" : "min-w-0"}>
        <h2 className="font-display text-[17px] leading-6 font-bold tracking-[-0.01em] text-heading">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-ink-2">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}
