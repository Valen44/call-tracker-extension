import { Clock, DollarSign, Hourglass, PhoneCall, Timer, TrendingUp } from "lucide-react";
import {
  type ChartMetric,
  type ExtendedCallStats,
  formatDuration,
  formatInt,
  formatUsd,
} from "../lib/metrics";
import { DeltaBadge } from "../components/primitives";
import { cn } from "@/lib/utils";

type TileConfig = {
  id: string;
  label: string;
  value: string;
  title: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  chartMetric?: ChartMetric;
  tone: "money" | "brand" | "neutral";
  delta?: {
    cur: number;
    prev: number;
    format: (n: number) => string;
    min?: number;
    invert?: boolean;
  };
};

export const KpiStrip = ({
  stats,
  prevStats,
  comparisonLabel,
  selectedMetric,
  onSelectMetric,
  hasComparison,
}: {
  stats: ExtendedCallStats;
  prevStats: ExtendedCallStats;
  comparisonLabel?: string;
  selectedMetric: ChartMetric;
  onSelectMetric: (metric: ChartMetric) => void;
  hasComparison: boolean;
}) => {
  const tiles: TileConfig[] = [
    {
      id: "earnings",
      label: "Earned",
      value: formatUsd(stats.totalEarnings),
      title: `Total earnings across ${stats.totalCalls} call${stats.totalCalls === 1 ? "" : "s"}`,
      icon: DollarSign,
      chartMetric: "earnings",
      tone: "money",
      delta: {
        cur: stats.totalEarnings,
        prev: prevStats.totalEarnings,
        format: (n) => formatUsd(n),
        min: 1,
      },
    },
    {
      id: "hourly",
      label: "Effective $/h",
      value: stats.avgHourlyRate > 0 ? formatUsd(stats.avgHourlyRate) : "—",
      title: "Earnings ÷ (in-call time + available wait time)",
      icon: TrendingUp,
      chartMetric: "hourly",
      tone: "money",
      delta: {
        cur: stats.avgHourlyRate,
        prev: prevStats.avgHourlyRate,
        format: (n) => `${formatUsd(n)}/h`,
        min: 1,
      },
    },
    {
      id: "calls",
      label: "Calls",
      value: formatInt(stats.totalCalls),
      title: `${stats.servicedCalls} serviced · ${stats.notServicedCalls} N-S · ${stats.onGoingCalls} live`,
      icon: PhoneCall,
      chartMetric: "calls",
      tone: "brand",
      delta: {
        cur: stats.totalCalls,
        prev: prevStats.totalCalls,
        format: formatInt,
        min: 5,
      },
    },
    {
      id: "duration",
      label: "In-call time",
      value: formatDuration(stats.totalTime),
      title: "Total call duration in selected range",
      icon: Clock,
      chartMetric: "duration",
      tone: "brand",
      delta: {
        cur: stats.totalTime,
        prev: prevStats.totalTime,
        format: (n) => formatDuration(n),
        min: 300,
      },
    },
    {
      id: "avgCall",
      label: "Avg call",
      value: formatDuration(stats.avgCallTime),
      title: "Mean call duration across all calls in range",
      icon: Timer,
      tone: "neutral",
      delta: {
        cur: stats.avgCallTime,
        prev: prevStats.avgCallTime,
        format: (n) => formatDuration(n),
        min: 60,
      },
    },
    {
      id: "avgAvail",
      label: "Avg avail",
      value: formatDuration(stats.avgAvailableTime),
      title: "Average idle wait time between calls (lower is usually better)",
      icon: Hourglass,
      tone: "neutral",
      delta: {
        cur: stats.avgAvailableTime,
        prev: prevStats.avgAvailableTime,
        format: (n) => formatDuration(n),
        min: 30,
        invert: true,
      },
    },
  ];

  return (
    <section
      aria-label="Key metrics"
      className="mb-4 rounded-2xl border border-line bg-card shadow-card overflow-hidden"
    >
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map((tile, index) => {
          const Icon = tile.icon;
          const isSelectable = Boolean(tile.chartMetric);
          const isSelected = tile.chartMetric === selectedMetric;
          const isMoney = tile.tone === "money";

          const innerClass = cn(
            "flex h-full flex-col justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors duration-150",
            isSelected
              ? isMoney
                ? "bg-money/[.07] ring-1 ring-inset ring-money/25"
                : "bg-brand/[.07] ring-1 ring-inset ring-brand/25"
              : isSelectable
              ? "hover:bg-soft/75"
              : ""
          );

          const borderClasses = cn(
            "p-1.5 border-line",
            index % 2 === 0 && "border-r lg:border-r",
            index % 2 === 1 && "border-r-0 md:border-r lg:border-r",
            index === 2 && "md:border-r-0 lg:border-r",
            index === 5 && "border-r-0 md:border-r-0 lg:border-r-0",
            index < 4 && "border-b lg:border-b-0",
            index === 2 && "md:border-b",
            index === 3 && "md:border-b-0"
          );

          const content = (
            <div className={innerClass}>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-[12.5px] truncate",
                    isSelected ? "font-medium text-ink" : "text-ink-2"
                  )}
                >
                  {tile.label}
                </span>
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-md",
                    isSelected
                      ? isMoney
                        ? "bg-money/15 text-money"
                        : "bg-brand/15 text-brand"
                      : "bg-soft text-muted-ink"
                  )}
                >
                  <Icon className="size-3" strokeWidth={1.6} />
                </span>
              </div>

              <div
                className={cn(
                  "mt-1.5 tnum text-[20px] sm:text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] truncate",
                  isSelected
                    ? isMoney
                      ? "text-money"
                      : "text-ink"
                    : "text-ink"
                )}
              >
                {tile.value}
              </div>

              <div className="mt-1 min-h-[16px] flex items-center min-w-0">
                {hasComparison && tile.delta && tile.delta.prev > 0 ? (
                  <DeltaBadge
                    cur={tile.delta.cur}
                    prev={tile.delta.prev}
                    format={tile.delta.format}
                    min={tile.delta.min}
                    invert={tile.delta.invert}
                    vs={comparisonLabel}
                    className="text-[11px] sm:text-[12px] truncate"
                  />
                ) : (
                  <span className="text-[11.5px] text-muted-ink">
                    {isSelected ? "Showing chart" : "\u00A0"}
                  </span>
                )}
              </div>
            </div>
          );

          if (isSelectable && tile.chartMetric) {
            return (
              <div key={tile.id} className={cn("min-w-0", borderClasses)}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectMetric(tile.chartMetric!)}
                  title={tile.title}
                  className="block h-full w-full min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {content}
                </button>
              </div>
            );
          }

          return (
            <div key={tile.id} title={tile.title} className={cn("min-w-0", borderClasses)}>
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
};
