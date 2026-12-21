import { Check, Target } from "lucide-react";
import { DeltaBadge, TickBar } from "../components/primitives";
import {
  type DailyGoalEta,
  type MonthlyProjection,
  formatCompactUsd,
  formatUsd,
} from "../lib/metrics";
import { cn } from "@/lib/utils";

export const GoalOverviewCard = ({
  todayEarnings,
  monthEarnings,
  prevMonthEarnings,
  monthComparisonLabel,
  yearEarnings,
  prevYearEarnings,
  yearComparisonLabel,
  goal,
  monthlyGoal,
  dailyEta,
  projection,
  onEditGoals,
}: {
  todayEarnings: number;
  monthEarnings: number;
  prevMonthEarnings: number;
  monthComparisonLabel: string;
  yearEarnings: number;
  prevYearEarnings: number;
  yearComparisonLabel: string;
  goal: number | null;
  monthlyGoal: number | null;
  dailyEta: DailyGoalEta | null;
  projection: MonthlyProjection;
  onEditGoals: () => void;
}) => {
  const hasDailyGoal = Boolean(goal && goal > 0);
  const dailyPct = hasDailyGoal ? Math.min(Math.round((todayEarnings / goal!) * 100), 999) : 0;
  const dailyRemaining = hasDailyGoal ? Math.max(0, goal! - todayEarnings) : 0;
  const dailyMet = hasDailyGoal && todayEarnings >= goal!;

  const hasMonthlyGoal = Boolean(monthlyGoal && monthlyGoal > 0);
  const monthlyPct = hasMonthlyGoal
    ? Math.min(Math.round((monthEarnings / monthlyGoal!) * 100), 999)
    : 0;
  const monthlyMet = hasMonthlyGoal && monthEarnings >= monthlyGoal!;
  const hasProjection = projection.source !== "none";
  const onTrack = hasMonthlyGoal && hasProjection && projection.projected >= monthlyGoal!;

  // Scale for horizontal monthly goal + projection bullet bar
  const barScale = hasMonthlyGoal
    ? Math.max(monthlyGoal!, projection.projected, monthEarnings, 1)
    : 1;
  const actualBarPct = Math.min(100, (monthEarnings / barScale) * 100);
  const projBarPct = hasProjection ? Math.min(100, (projection.projected / barScale) * 100) : actualBarPct;
  const goalMarkerPct = hasMonthlyGoal ? Math.min(100, (monthlyGoal! / barScale) * 100) : 100;

  return (
    <div className="rounded-2xl border border-line bg-soft p-2 shadow-card">
      <div className="flex items-center justify-between px-2 pt-0.5 pb-1.5 text-[12px] text-ink-2">
        <span className="font-medium">Goals & pacing</span>
        <button
          type="button"
          onClick={onEditGoals}
          className="text-muted-ink hover:text-ink transition-colors text-[11.5px]"
        >
          Edit
        </button>
      </div>

      {/* Daily goal inner card */}
      <div className="rounded-xl border border-line bg-card p-3 shadow-card">
        {hasDailyGoal ? (
          <>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11.5px] text-muted-ink">Today</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 tnum text-[11px] font-medium shrink-0",
                  dailyMet ? "bg-money/12 text-money" : "bg-soft text-ink-2"
                )}
              >
                {dailyMet && <Check className="size-3" strokeWidth={2.2} />}
                {dailyPct}%
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 tnum min-w-0">
              <span className="text-[24px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
                {formatUsd(todayEarnings)}
              </span>
              <span className="text-[12px] text-muted-ink whitespace-nowrap">
                of {formatUsd(goal!, 0)}
              </span>
            </div>

            <div className="mt-2">
              <TickBar
                value={todayEarnings}
                goal={goal!}
                ticks={40}
                heightClass="h-4"
                tone="money"
                label={`${formatUsd(todayEarnings)} of ${formatUsd(goal!, 0)} daily goal`}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] tnum">
              <span className={dailyMet ? "font-medium text-money" : "text-muted-ink"}>
                {dailyMet ? "Daily goal reached" : `${formatUsd(dailyRemaining)} to go`}
              </span>
              {!dailyMet && dailyEta ? (
                <span
                  className="font-medium text-ink-2 truncate"
                  title={dailyEta.tooltip}
                >
                  {dailyEta.label} · {dailyEta.portalName}
                </span>
              ) : (
                <span className="text-muted-ink">All portals</span>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11.5px] text-muted-ink">Today</span>
              <div className="tnum text-[24px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
                {formatUsd(todayEarnings)}
              </div>
            </div>
            <button
              type="button"
              onClick={onEditGoals}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-soft px-2.5 py-1.5 text-[12px] font-medium text-ink hover:bg-line/70 transition-colors"
            >
              <Target className="size-3.5 text-muted-ink" strokeWidth={1.6} />
              Set goal
            </button>
          </div>
        )}
      </div>

      {/* Monthly goal + projection inner card */}
      <div className="mt-1.5 rounded-xl border border-line bg-card p-3 shadow-card">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11.5px] text-muted-ink">This month</span>
            <DeltaBadge
              cur={monthEarnings}
              prev={prevMonthEarnings}
              format={(n) => formatUsd(n, 0)}
              min={1}
              vs={monthComparisonLabel}
              className="text-[11px]"
            />
          </div>
          {hasMonthlyGoal ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 tnum text-[11px] font-medium shrink-0",
                monthlyMet ? "bg-money/12 text-money" : "bg-soft text-ink-2"
              )}
            >
              {monthlyMet && <Check className="size-3" strokeWidth={2.2} />}
              {monthlyPct}%
            </span>
          ) : (
            <button
              type="button"
              onClick={onEditGoals}
              className="text-[11px] font-medium text-brand hover:underline shrink-0"
            >
              Set goal
            </button>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 tnum">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[20px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink">
              {formatUsd(monthEarnings)}
            </span>
            {hasMonthlyGoal && (
              <span className="text-[12px] text-muted-ink whitespace-nowrap">
                of {formatUsd(monthlyGoal!, 0)}
              </span>
            )}
          </div>
          <span
            className="text-[11px] text-muted-ink whitespace-nowrap"
            title={projection.formulaTooltip}
          >
            {projection.daysLeft}d left
          </span>
        </div>

        {hasMonthlyGoal && (
          <div
            className="relative mt-2 h-2.5 w-full rounded-full bg-soft overflow-hidden"
            role="img"
            aria-label={`Monthly earnings ${formatUsd(monthEarnings)} of ${formatUsd(monthlyGoal!, 0)}, projected ${formatUsd(projection.projected)}`}
            title={projection.formulaTooltip}
          >
            {/* Projected tail segment */}
            {hasProjection && projBarPct > actualBarPct && (
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-0 rounded-r-full border border-dashed transition-all duration-300",
                  onTrack
                    ? "border-money/60 bg-money/18"
                    : "border-warn/70 bg-warn/20"
                )}
                style={{
                  left: `${actualBarPct}%`,
                  width: `${projBarPct - actualBarPct}%`,
                }}
              />
            )}

            {/* Actual earned bar */}
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 rounded-full bg-money transition-all duration-300"
              style={{ width: `${actualBarPct}%` }}
            />

            {/* Goal target tick line */}
            {goalMarkerPct < 99.5 && (
              <span
                aria-hidden
                className="absolute inset-y-0 w-[2px] bg-ink/80"
                style={{ left: `calc(${goalMarkerPct}% - 1px)` }}
              />
            )}
          </div>
        )}

        {/* Projection line */}
        <div
          className="mt-2 flex items-center justify-between gap-2 text-[11.5px] tnum border-t border-line pt-1.5"
          title={projection.formulaTooltip}
        >
          <span className="text-muted-ink truncate">
            {hasProjection ? (
              <>
                Est.{" "}
                <strong className="font-semibold text-ink">
                  {formatUsd(projection.projected, 0)}
                </strong>
                <span className="mx-1.5 text-line-strong">·</span>
                <span>{projection.sourceLabel}</span>
              </>
            ) : (
              "Est. —"
            )}
          </span>

          {hasProjection && (
            <span
              className={cn(
                "shrink-0 font-medium",
                hasMonthlyGoal
                  ? onTrack
                    ? "text-money"
                    : "text-warn"
                  : "text-ink-2"
              )}
            >
              {hasMonthlyGoal
                ? onTrack
                  ? "On track"
                  : `${formatCompactUsd(monthlyGoal! - projection.projected)} short`
                : `${formatUsd(projection.dailyAvg)}/d`}
            </span>
          )}
        </div>
      </div>

      {/* Year quiet baseline */}
      <div className="mt-1.5 flex items-baseline justify-between gap-2 px-2 py-0.5 tnum">
        <span className="text-[11.5px] text-muted-ink">This year</span>
        <div className="flex items-baseline gap-2">
          <span className="text-[13.5px] font-semibold text-ink">
            {formatUsd(yearEarnings)}
          </span>
          <DeltaBadge
            cur={yearEarnings}
            prev={prevYearEarnings}
            format={(n) => formatUsd(n, 0)}
            min={1}
            vs={yearComparisonLabel}
            className="text-[11px]"
          />
        </div>
      </div>
    </div>
  );
};
