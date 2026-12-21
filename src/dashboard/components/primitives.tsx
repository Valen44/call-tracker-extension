import React from "react";
import { cn } from "@/lib/utils";
import { Check, CircleDot, Minus } from "lucide-react";

/** Delta badge vs previous equal-length period. Tiny bases show "was N" in grey. */
export const DeltaBadge: React.FC<{
  cur: number;
  prev: number;
  format: (n: number) => string;
  min?: number;
  invert?: boolean;
  vs?: string;
  className?: string;
}> = ({ cur, prev, format, min = 5, invert = false, vs, className }) => {
  if (!Number.isFinite(prev) || prev <= 0) return null;

  if (prev < min) {
    return (
      <span
        className={cn("inline-flex items-center gap-1 text-[12px] text-muted-ink tnum", className)}
        title={`${vs ?? "Previous period"}: ${format(prev)}`}
      >
        <span>was {format(prev)}</span>
      </span>
    );
  }

  const pct = ((cur - prev) / prev) * 100;
  const rounded = Math.round(pct);
  if (rounded === 0) {
    return (
      <span
        className={cn("inline-flex items-center gap-1 text-[12px] text-muted-ink tnum", className)}
        title={`${vs ?? "Previous period"}: ${format(prev)}`}
      >
        <span>±0%</span>
        {vs && <span>{vs}</span>}
      </span>
    );
  }

  const isUp = pct > 0;
  const isGood = invert ? !isUp : isUp;
  const label =
    Math.abs(pct) > 999
      ? isUp
        ? "10×+"
        : "−99%"
      : `${isUp ? "▲" : "▼"} ${Math.abs(rounded)}%`;

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-[12px] tnum whitespace-nowrap", className)}
      title={`${vs ?? "Previous period"}: ${format(prev)}`}
    >
      <span className={cn("font-medium", isGood ? "text-up" : "text-down")}>{label}</span>
      {vs && <span className="text-muted-ink">{vs}</span>}
    </span>
  );
};

/** Target tick bar: thin vertical ticks, single entity hue for filled ticks. */
export const TickBar: React.FC<{
  value: number;
  goal: number;
  ticks?: number;
  heightClass?: string;
  tone?: "money" | "brand";
  label?: string;
}> = ({ value, goal, ticks = 48, heightClass = "h-6", tone = "money", label }) => {
  const ratio = goal > 0 ? Math.max(0, Math.min(1, value / goal)) : 0;
  const filledCount = Math.round(ratio * ticks);
  const fillClass = tone === "money" ? "bg-money" : "bg-brand";

  return (
    <div
      className={cn("flex w-full items-stretch gap-[2px] sm:gap-[3px]", heightClass)}
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${Math.round(ratio * 100)}% of goal`}
    >
      {Array.from({ length: ticks }, (_, i) => (
        <span
          key={i}
          className={cn(
            "flex-1 rounded-[1px] transition-colors duration-200",
            i < filledCount ? fillClass : "bg-line-strong/60"
          )}
        />
      ))}
    </div>
  );
};

/** Call status chip carrying both shape/icon and text so color is never the sole cue. */
export const StatusBadge: React.FC<{
  status: "onGoing" | "serviced" | "notServiced";
  compact?: boolean;
}> = ({ status, compact = false }) => {
  if (status === "onGoing") {
    return (
      <span
        title="Call currently in progress — edit to resolve if stuck"
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-warn/15 text-ink font-medium ring-1 ring-inset ring-warn/35 whitespace-nowrap",
          compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-[12px]"
        )}
      >
        <CircleDot className="size-3 text-warn live-dot" strokeWidth={1.75} />
        <span>Live</span>
      </span>
    );
  }
  if (status === "notServiced") {
    return (
      <span
        title="Not serviced (below minimum billable duration)"
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-down/10 text-down font-medium ring-1 ring-inset ring-down/25 whitespace-nowrap",
          compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-[12px]"
        )}
      >
        <Minus className="size-3" strokeWidth={2} />
        <span>N-S</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-soft text-ink-2 font-medium whitespace-nowrap",
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-[12px]"
      )}
    >
      <Check className="size-3 text-money" strokeWidth={2} />
      <span>Serviced</span>
    </span>
  );
};
