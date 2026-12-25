import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/lib/icons";

/** Paginacija preko URL-a (`?page=`), radi i bez JavaScripta. */
export function Pagination({
  page,
  pageSize,
  total,
  hrefFor,
  labels,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
  labels: { showing: string; of: string; previous: string; next: string };
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  const btn = "inline-flex h-9 items-center gap-1 rounded-control border border-border bg-surface px-3 text-[13.5px] font-semibold text-heading";
  return (
    <nav aria-label="Stranice" className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
      <p className="text-[13px] text-ink-2 tnum">
        {labels.showing} {from}–{to} {labels.of} {total}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} className={cn(btn, "hover:bg-soft")} scroll={false}>
            <Icon name="chevron-left" size={16} />
            {labels.previous}
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(btn, "opacity-45")}>
            <Icon name="chevron-left" size={16} />
            {labels.previous}
          </span>
        )}
        <span className="px-1 text-[13px] text-ink-2 tnum">
          {page} / {pages}
        </span>
        {page < pages ? (
          <Link href={hrefFor(page + 1)} className={cn(btn, "hover:bg-soft")} scroll={false}>
            {labels.next}
            <Icon name="chevron-right" size={16} />
          </Link>
        ) : (
          <span aria-disabled="true" className={cn(btn, "opacity-45")}>
            {labels.next}
            <Icon name="chevron-right" size={16} />
          </span>
        )}
      </div>
    </nav>
  );
}
