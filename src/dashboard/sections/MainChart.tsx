import { useMemo, useState } from "react";
import {
  type ChartMetric,
  type ChartPoint,
  formatCompact,
  formatCompactUsd,
  formatDuration,
  formatMetricValue,
  formatUsd,
  getMetricValue,
  niceTicks,
} from "../lib/metrics";
import { cn } from "@/lib/utils";

const METRIC_META: Record<
  ChartMetric,
  { label: string; tone: "money" | "brand"; short: string }
> = {
  earnings: { label: "Earnings", tone: "money", short: "Earned" },
  hourly: { label: "Effective $/h", tone: "money", short: "$/h" },
  calls: { label: "Calls", tone: "brand", short: "Calls" },
  duration: { label: "In-call time", tone: "brand", short: "Time" },
};

const formatAxisTick = (v: number, metric: ChartMetric): string => {
  if (v === 0) return "0";
  if (metric === "earnings" || metric === "hourly") return formatCompactUsd(v);
  if (metric === "duration") {
    if (v >= 3600) return `${Math.round((v / 3600) * 10) / 10}h`;
    return `${Math.round(v / 60)}m`;
  }
  return formatCompact(v);
};

export const MainChart = ({
  points,
  granularity,
  metric,
  onMetricChange,
  totalValue,
  periodLabel,
  colorMap,
  onDrillDate,
}: {
  points: ChartPoint[];
  granularity: "hour" | "day" | "month";
  metric: ChartMetric;
  onMetricChange: (m: ChartMetric) => void;
  totalValue: number;
  periodLabel: string;
  colorMap: Record<string, string>;
  onDrillDate: (dateKey: string) => void;
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const meta = METRIC_META[metric];
  const isMoney = meta.tone === "money";

  const values = useMemo(() => points.map((p) => getMetricValue(p, metric)), [points, metric]);
  const rawMax = Math.max(0, ...values);
  const ticks = useMemo(() => niceTicks(rawMax, 4), [rawMax]);
  const chartMax = ticks[ticks.length - 1] || 1;

  const nonZero = values.filter((v) => v > 0);
  const avgValue =
    nonZero.length > 0 ? nonZero.reduce((a, b) => a + b, 0) / nonZero.length : 0;
  const peakIdx =
    rawMax > 0 ? values.findIndex((v) => v === rawMax) : -1;
  const peakPoint = peakIdx >= 0 ? points[peakIdx] : null;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const activeValue = activePoint ? getMetricValue(activePoint, metric) : totalValue;
  const headlineLabel = activePoint
    ? activePoint.fullLabel + (activePoint.isPartial ? " · partial" : "")
    : `${meta.label} · ${periodLabel}`;

  const labelStep = points.length > 18 ? Math.ceil(points.length / 8) : points.length > 12 ? 2 : 1;

  const companyBreakdown = activePoint
    ? Object.entries(activePoint.byCompany).sort((a, b) => b[1].earnings - a[1].earnings)
    : [];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-2.5 mb-4">
        <div aria-live="polite" className="min-w-0">
          <p className="text-[12.5px] text-muted-ink truncate">{headlineLabel}</p>
          <p className="mt-0.5 tnum text-[26px] sm:text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
            {formatMetricValue(activeValue, metric)}
          </p>
        </div>

        <div
          className="inline-flex h-8 max-w-full shrink-0 items-center rounded-lg bg-soft p-0.5 border border-line"
          role="tablist"
          aria-label="Chart metric"
        >
          {(["earnings", "hourly", "calls", "duration"] as ChartMetric[]).map((m) => {
            const active = metric === m;
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onMetricChange(m)}
                className={cn(
                  "h-full rounded-[6px] px-2 sm:px-2.5 text-[12px] font-medium transition-colors whitespace-nowrap",
                  active ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
                )}
              >
                {METRIC_META[m].short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Plot area */}
      <div
        className="relative flex-1 min-h-[196px] flex flex-col justify-end select-none"
        onPointerLeave={() => setHoveredIdx(null)}
      >
        <div className="relative flex-1 min-h-[168px]">
          {/* Y-axis ticks & gridlines aligned to exact 0..chartMax bounds */}
          <div className="pointer-events-none absolute inset-x-0 top-[8px] bottom-[8px] flex flex-col justify-between">
            {[...ticks].reverse().map((tick, idx) => (
              <div key={idx} className="relative flex items-center">
                <div className="mr-11 sm:mr-12 w-full border-t border-line/80" />
                <span className="absolute right-0 -translate-y-1/2 top-1/2 w-10 text-right tnum text-[11px] leading-none text-muted-ink">
                  {formatAxisTick(tick, metric)}
                </span>
              </div>
            ))}
          </div>

          {/* Bars share exact same top-[8px] bottom-[8px] bounds as gridlines */}
          <div className="absolute inset-x-0 top-[8px] bottom-[8px] flex items-end gap-[3px] sm:gap-[6px] pr-11 sm:pr-12">
            {rawMax === 0 && (
              <div className="pointer-events-none absolute inset-0 right-12 flex items-center justify-center">
                <span className="rounded-lg bg-soft/90 px-3 py-1.5 text-[12.5px] text-muted-ink">
                  No activity in this range
                </span>
              </div>
            )}

            {points.map((pt, i) => {
              const v = values[i];
              const heightPct = rawMax > 0 && v > 0 ? Math.max(3, (v / chartMax) * 100) : 0;
              const isHovered = hoveredIdx === i;
              const isDimmed = hoveredIdx !== null && hoveredIdx !== i;
              const clickable = granularity === "day" && Boolean(pt.dateKey);

              return (
                <div
                  key={pt.key}
                  className="relative flex h-full flex-1 items-end justify-center"
                >
                  <button
                    type="button"
                    aria-label={`${pt.fullLabel}: ${formatMetricValue(v, metric)}`}
                    onPointerEnter={() => setHoveredIdx(i)}
                    onFocus={() => setHoveredIdx(i)}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={() => {
                      if (clickable && pt.dateKey) onDrillDate(pt.dateKey);
                    }}
                    className={cn(
                      "group relative flex h-full w-full items-end justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                      clickable ? "cursor-pointer" : "cursor-default"
                    )}
                  >
                    {/* Subtle hover column track */}
                    <span
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute inset-x-[-1px] inset-y-0 rounded-md transition-colors duration-100",
                        isHovered ? "bg-soft/75" : "bg-transparent"
                      )}
                    />

                    {/* Bar fill with solid top cap */}
                    {v > 0 ? (
                      <span
                        className={cn(
                          "relative w-full max-w-[38px] overflow-hidden rounded-t-[6px] transition-[height,opacity] duration-300 ease-out",
                          pt.isPartial
                            ? isMoney
                              ? "border border-dashed border-money/70 bg-money/15"
                              : "border border-dashed border-brand/70 bg-brand/15"
                            : isMoney
                            ? "bg-money/20"
                            : "bg-brand/20",
                          isDimmed && "opacity-45",
                          isHovered && (isMoney ? "bg-money/35" : "bg-brand/35")
                        )}
                        style={{ height: `${heightPct}%` }}
                      >
                        {!pt.isPartial && (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute inset-x-0 top-0 h-[5px] rounded-t-[6px]",
                              isMoney ? "bg-money" : "bg-brand"
                            )}
                          />
                        )}
                      </span>
                    ) : (
                      <span
                        aria-hidden
                        className={cn(
                          "relative h-[2px] w-full max-w-[38px] rounded-full bg-line/70",
                          isHovered && "bg-line-strong"
                        )}
                      />
                    )}

                    {/* Dark tooltip anchored above active bar */}
                    {isHovered && (
                      <div
                        role="tooltip"
                        className={cn(
                          "pointer-events-none absolute bottom-[calc(100%+8px)] z-30 min-w-[148px] rounded-lg bg-tip px-2.5 py-2 text-left text-tip-ink shadow-pop",
                          i < 2
                            ? "left-0"
                            : i >= points.length - 2
                            ? "right-0"
                            : "left-1/2 -translate-x-1/2"
                        )}
                      >
                        <div className="tnum text-[14px] font-semibold leading-tight">
                          {formatMetricValue(v, metric)}
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-75 whitespace-nowrap">
                          {pt.fullLabel}
                          {pt.isPartial ? " (partial)" : ""}
                        </div>
                        {pt.calls > 0 && (
                          <div className="mt-1.5 border-t border-white/15 pt-1 text-[11px] tnum flex flex-col gap-0.5">
                            <div className="flex justify-between gap-3">
                              <span className="opacity-70">Calls</span>
                              <span>{pt.calls}</span>
                            </div>
                            <div className="flex justify-between gap-3">
                              <span className="opacity-70">In-call</span>
                              <span>{formatDuration(pt.duration)}</span>
                            </div>
                            {companyBreakdown.slice(0, 3).map(([name, c]) => (
                              <div key={name} className="flex justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 opacity-85 truncate">
                                  <span
                                    className="size-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: colorMap[name] || "#7b96ff" }}
                                  />
                                  <span className="truncate">{name}</span>
                                </span>
                                <span>{formatUsd(c.earnings)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* X-axis labels */}
        <div className="mt-1.5 flex items-center gap-[3px] sm:gap-[6px] pr-11 sm:pr-12">
          {points.map((pt, i) => {
            const show =
              i % labelStep === 0 || i === points.length - 1 || pt.isToday || pt.isPartial;
            return (
              <div
                key={pt.key}
                className={cn(
                  "flex-1 text-center tnum text-[11px] leading-none truncate",
                  hoveredIdx === i
                    ? "font-medium text-ink"
                    : pt.isPartial
                    ? isMoney
                      ? "font-medium text-money"
                      : "font-medium text-brand"
                    : "text-muted-ink"
                )}
              >
                {show ? (granularity === "hour" ? `${pt.label}h` : pt.label) : ""}
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary chips */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-[11.5px] tnum">
          <span className="text-muted-ink">
            {granularity === "hour" ? "Hourly avg" : granularity === "day" ? "Daily avg" : "Monthly avg"}
          </span>
          <span className="font-medium text-ink">
            {avgValue > 0 ? formatMetricValue(avgValue, metric) : "—"}
          </span>
        </span>

        {peakPoint && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-[11.5px] tnum">
            <span className="text-muted-ink">Peak</span>
            <span className="font-medium text-ink">
              {granularity === "hour" ? `${peakPoint.label}:00` : peakPoint.label}
              {" · "}
              {formatMetricValue(rawMax, metric)}
            </span>
          </span>
        )}

        <span className="ml-auto hidden sm:inline-flex items-center gap-2 text-[11px] text-muted-ink">
          <span className="inline-flex items-center gap-1">
            <span
              className={cn(
                "size-2 rounded-[2px]",
                isMoney ? "bg-money" : "bg-brand"
              )}
            />
            Complete
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className={cn(
                "size-2 rounded-[2px] border border-dashed",
                isMoney ? "border-money bg-money/15" : "border-brand bg-brand/15"
              )}
            />
            Partial
          </span>
        </span>
      </div>
    </div>
  );
};
