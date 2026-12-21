import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  type DaySummary,
  formatCompactUsd,
  formatDuration,
  formatUsd,
  toLocalDateKey,
} from "../lib/metrics";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export const CalendarSection = ({
  dayMap,
  selectedDateKey,
  onSelectDate,
  goal,
}: {
  dayMap: Record<string, DaySummary>;
  selectedDateKey?: string;
  onSelectDate: (dateKey: string) => void;
  goal: number | null;
}) => {
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const [cursor, setCursor] = useState(
    () => new Date(now.getFullYear(), now.getMonth(), 1)
  );

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthTitle = cursor.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const cells = useMemo(() => {
    const firstOfMonth = new Date(year, month, 1);
    const lead = (firstOfMonth.getDay() + 6) % 7; // Monday-first
    const result: { date: Date; key: string; outside: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(year, month, 1 - lead + i);
      result.push({
        date: d,
        key: toLocalDateKey(d),
        outside: d.getMonth() !== month,
      });
    }
    return result;
  }, [year, month]);

  const { monthTotal, maxDayEarnings, activeDays } = useMemo(() => {
    let total = 0;
    let max = 0;
    let count = 0;
    for (const c of cells) {
      if (c.outside) continue;
      const s = dayMap[c.key];
      if (s && s.earnings > 0) {
        total += s.earnings;
        if (s.earnings > max) max = s.earnings;
        count += 1;
      }
    }
    return { monthTotal: total, maxDayEarnings: max, activeDays: count };
  }, [cells, dayMap]);

  const tierClass = (earnings: number, outside: boolean) => {
    if (outside) return "bg-transparent text-muted-ink/45";
    if (!earnings || earnings <= 0) return "bg-soft/45 text-ink-2 hover:bg-soft";
    const denom = goal && goal > 0 ? goal : maxDayEarnings || 1;
    const ratio = earnings / denom;
    if (ratio >= 1) return "bg-money/30 text-ink hover:bg-money/40";
    if (ratio >= 0.6) return "bg-money/20 text-ink hover:bg-money/30";
    return "bg-money/10 text-ink hover:bg-money/20";
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">{monthTitle}</h2>
          <p className="tnum text-[12px] text-muted-ink mt-0.5">
            {formatUsd(monthTotal)} · {activeDays} active {activeDays === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            className="grid size-7 place-items-center rounded-lg border border-line bg-card text-ink-2 hover:bg-soft hover:text-ink transition-colors"
          >
            <ChevronLeft className="size-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(now.getFullYear(), now.getMonth(), 1))}
            className="h-7 rounded-lg border border-line bg-card px-2 text-[11.5px] font-medium text-ink-2 hover:bg-soft hover:text-ink transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            className="grid size-7 place-items-center rounded-lg border border-line bg-card text-ink-2 hover:bg-soft hover:text-ink transition-colors"
          >
            <ChevronRight className="size-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-[11px] font-medium text-muted-ink">
            {w}
          </div>
        ))}
      </div>

      {/* 6 fixed rows — no height jump */}
      <div className="grid grid-cols-7 gap-1.5 flex-1">
        {cells.map((cell) => {
          const summary = dayMap[cell.key];
          const earnings = summary?.earnings ?? 0;
          const isToday = cell.key === todayKey;
          const isSelected = cell.key === selectedDateKey;
          const hasOngoing = Boolean(summary?.onGoing);

          const tip = summary
            ? `${cell.date.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })} · ${formatUsd(earnings)} · ${summary.calls} call${summary.calls === 1 ? "" : "s"} · ${formatDuration(summary.duration)}`
            : cell.date.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              });

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => onSelectDate(cell.key)}
              title={tip}
              aria-pressed={isSelected}
              className={cn(
                "relative flex min-h-[46px] flex-col items-center justify-center rounded-[10px] px-0.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                tierClass(earnings, cell.outside),
                isSelected && "ring-2 ring-inset ring-brand bg-brand/[.08]",
                isToday && !isSelected && "ring-1 ring-inset ring-ink/35"
              )}
            >
              <span
                className={cn(
                  "tnum text-[11.5px] leading-none",
                  isToday ? "font-semibold text-ink" : cell.outside ? "font-normal" : "font-medium"
                )}
              >
                {cell.date.getDate()}
              </span>
              {earnings > 0 && !cell.outside ? (
                <span className="mt-1 tnum text-[10.5px] font-medium leading-none text-ink tracking-[-0.02em]">
                  {formatCompactUsd(earnings)}
                </span>
              ) : summary && summary.calls > 0 && !cell.outside ? (
                <span className="mt-1 tnum text-[10px] leading-none text-muted-ink">
                  {summary.calls}c
                </span>
              ) : (
                <span className="mt-1 h-[10.5px]" aria-hidden />
              )}

              {hasOngoing && !cell.outside && (
                <span
                  aria-label="Has live call"
                  className="absolute right-1 top-1 size-1.5 rounded-full bg-warn live-dot"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-[11px] text-muted-ink">
        <span>Click a day to filter</span>
        <div className="flex items-center gap-1">
          <span>Low</span>
          <span className="size-2.5 rounded-[3px] bg-soft border border-line" />
          <span className="size-2.5 rounded-[3px] bg-money/10" />
          <span className="size-2.5 rounded-[3px] bg-money/20" />
          <span className="size-2.5 rounded-[3px] bg-money/30" />
          <span>{goal ? `≥${formatUsd(goal, 0)}` : "High"}</span>
        </div>
      </div>
    </div>
  );
};
