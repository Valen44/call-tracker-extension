import { Check, Target } from "lucide-react";
import { TickBar } from "@/dashboard/components/primitives";
import { type DailyGoalEta, formatUsd } from "@/dashboard/lib/metrics";

export const ProgressCard = ({
  todayTotalEarnings,
  goal,
  dailyEta,
  onOpenDashboard,
}: {
  todayTotalEarnings: number;
  goal: number | null;
  dailyEta?: DailyGoalEta | null;
  onOpenDashboard: () => void;
}) => {
  if (!goal) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-soft px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Target className="size-4 shrink-0 text-muted-ink" strokeWidth={1.5} />
          <span className="text-[12.5px] text-ink-2 truncate">No daily goal set</span>
        </div>
        <button
          type="button"
          onClick={onOpenDashboard}
          className="shrink-0 rounded-md px-2 py-1 text-[12px] font-medium text-brand hover:bg-card transition-colors"
        >
          Set goal
        </button>
      </div>
    );
  }

  const pct = Math.min(Math.round((todayTotalEarnings / goal) * 100), 999);
  const remaining = Math.max(0, goal - todayTotalEarnings);
  const met = todayTotalEarnings >= goal;

  return (
    <div className="rounded-2xl border border-line bg-soft p-1.5 shrink-0">
      <div className="flex items-center justify-between px-2 pb-1 text-[11px] text-ink-2">
        <span className="font-medium">Daily goal</span>
        <span className="tnum text-muted-ink">All portals</span>
      </div>
      <div className="rounded-xl border border-line bg-card px-3 py-2 shadow-card">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <div className="flex items-baseline gap-1.5 tnum">
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
              {formatUsd(todayTotalEarnings)}
            </span>
            <span className="text-[11.5px] text-muted-ink">of {formatUsd(goal, 0)}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 tnum text-[11.5px] font-medium ${
              met ? "text-money" : "text-ink-2"
            }`}
          >
            {met && <Check className="size-3" strokeWidth={2} />}
            {pct}%
          </span>
        </div>

        <TickBar
          value={todayTotalEarnings}
          goal={goal}
          ticks={36}
          heightClass="h-3.5"
          tone="money"
          label={`${formatUsd(todayTotalEarnings)} of ${formatUsd(goal, 0)} daily goal`}
        />

        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] tnum">
          <span className={met ? "text-money font-medium" : "text-muted-ink"}>
            {met ? "Goal reached" : `${formatUsd(remaining)} to go`}
          </span>
          {!met && dailyEta && (
            <span
              className="font-medium text-ink-2 truncate"
              title={dailyEta.tooltip}
            >
              {dailyEta.label} · {dailyEta.portalName}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
