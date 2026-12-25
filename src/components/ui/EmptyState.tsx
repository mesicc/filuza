import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "@/lib/icons";

/** Prazno stanje: ikona, naslov, kratko objašnjenje i akcija. */
export function EmptyState({
  icon = "sprout",
  title,
  text,
  action,
  className,
  compact,
}: {
  icon?: string;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center text-center", compact ? "px-4 py-8" : "px-6 py-14", className)}>
      <span className={cn("grid place-items-center rounded-2xl bg-soft text-accent", compact ? "size-12" : "size-14")}>
        <Icon name={icon} size={compact ? 22 : 26} />
      </span>
      <h2 className={cn("mt-4 font-display font-bold tracking-[-0.015em] text-heading", compact ? "text-[17px]" : "text-[20px]")}>
        {title}
      </h2>
      {text && <p className="mt-1.5 max-w-[420px] text-[14.5px] leading-[22px] text-ink-2">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
