"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { IconTile } from "@/components/ui/primitives";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { money } from "@/lib/utils/format";
import { ChartTooltip } from "./ChartTooltip";

export interface DonutSlice {
  id: string;
  name: string;
  icon: string;
  color: string;
  total: number;
}

const MAX_SLICES = 6;

/** Raspodjela troškova po kategorijama: krug + legenda s iznosima i postocima. */
export function CategoryDonut({
  data,
  totalLabel,
}: {
  data: DonutSlice[];
  totalLabel: string;
}) {
  const { currency } = useI18n();
  const total = data.reduce((s, d) => s + d.total, 0);
  const slices =
    data.length > MAX_SLICES
      ? [
          ...data.slice(0, MAX_SLICES - 1),
          {
            id: "rest",
            name: "Ostale kategorije",
            icon: "circle-ellipsis",
            color: "#94A3B8",
            total: data.slice(MAX_SLICES - 1).reduce((s, d) => s + d.total, 0),
          },
        ]
      : data;

  return (
    // Raspored prema širini kartice (container query), ne ekrana: legenda ide pored
    // kruga tek kad za nju ima mjesta, inače ispod (iPhone, uska kolona na iPadu).
    <div className="@container">
      <div className="grid items-center gap-5 @[34rem]:grid-cols-[180px_1fr]">
        <div className="relative mx-auto size-[180px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="total"
                nameKey="name"
                innerRadius={62}
                outerRadius={88}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {slices.map((s) => (
                  <Cell key={s.id} fill={s.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-[11.5px] text-ink-2">{totalLabel}</p>
              <p className="amount text-[17px] text-ink">
                {money(total, currency)}
              </p>
            </div>
          </div>
        </div>
        <ul className="grid gap-2.5">
          {slices.map((s) => (
            <li key={s.id} className="flex items-center gap-3">
              <IconTile icon={s.icon} color={s.color} size={32} />
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">
                {s.name}
              </span>
              <span className="text-[12.5px] text-ink-2 tnum">
                {total > 0 ? Math.round((s.total / total) * 100) : 0}%
              </span>
              <span className="w-[104px] shrink-0 text-right whitespace-nowrap text-[14px] font-semibold text-ink tnum">
                {money(s.total, currency)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
