import * as React from "react";
import { Calendar as CalendarIcon, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { type Period } from "@/services/callService";
import { CallContext } from "../context/CallContext";
import { formatShortDate, getDaysCount, getPeriodLabel, toLocalDateKey } from "../lib/metrics";
import { cn } from "@/lib/utils";

const DAY_MS = 86400000;
const ymdUtc = (t: number) => new Date(t).toISOString().slice(0, 10);
const monthOf = (d: string) => `${d.slice(0, 7)}-01`;
const addMonths = (first: string, n: number) => {
  const d = new Date(`${first}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return ymdUtc(d.getTime());
};

const PRESETS: { label: string; period: Period; group: 1 | 2 }[] = [
  { label: "Today", period: "today", group: 1 },
  { label: "This week", period: "week", group: 1 },
  { label: "This month", period: "month", group: 1 },
  { label: "This year", period: "year", group: 2 },
  { label: "All time", period: "allTime", group: 2 },
];

function RangeCalendar({
  from,
  to,
  max,
  onChange,
}: {
  from: string;
  to: string;
  max: string;
  onChange: (from: string, to: string) => void;
}) {
  const [month, setMonth] = React.useState(() => monthOf(to || from || max));
  const [hover, setHover] = React.useState("");

  const start = Date.parse(`${month}T00:00:00Z`);
  const lead = (new Date(start).getUTCDay() + 6) % 7; // Monday-first
  const days = Array.from({ length: 42 }, (_, i) => ymdUtc(start + (i - lead) * DAY_MS));
  const end = to || (from && hover > from ? hover : "");
  const pick = (d: string) => (!from || to || d < from ? onChange(d, "") : onChange(from, d));
  const title = new Date(start).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="select-none" onPointerLeave={() => setHover("")}>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth((m) => addMonths(m, -1))}
          className="grid size-7 place-items-center rounded-full text-ink-2 hover:bg-soft hover:text-ink transition-colors"
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="text-[13px] font-medium text-ink" aria-live="polite">
          {title}
        </div>
        <button
          type="button"
          aria-label="Next month"
          disabled={month >= monthOf(max)}
          onClick={() => setMonth((m) => addMonths(m, 1))}
          className="grid size-7 place-items-center rounded-full text-ink-2 hover:bg-soft hover:text-ink disabled:opacity-30 transition-colors"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-muted-ink">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => (
          <div key={w} className="pb-1">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5" role="grid" aria-label={title}>
        {days.map((d, i) => {
          const out = d.slice(0, 7) !== month.slice(0, 7);
          const off = d > max;
          const isStart = d === from;
          const isEnd = Boolean(end) && d === end;
          const inside = Boolean(from) && Boolean(end) && d > from && d < end;
          const isToday = d === max;
          const band = "absolute inset-y-0 bg-brand/12";

          return (
            <div key={d} className="relative flex h-8 items-center justify-center">
              {(inside || (isEnd && !isStart)) && (
                <span
                  aria-hidden
                  className={cn(band, "left-0 right-1/2", i % 7 === 0 && "rounded-l-full")}
                />
              )}
              {(inside || (isStart && Boolean(end) && end !== from)) && (
                <span
                  aria-hidden
                  className={cn(band, "left-1/2 right-0", i % 7 === 6 && "rounded-r-full")}
                />
              )}
              <button
                type="button"
                disabled={off}
                aria-pressed={isStart || isEnd}
                onClick={() => pick(d)}
                onPointerEnter={() => setHover(d)}
                className={cn(
                  "relative grid size-8 place-items-center rounded-full text-[12.5px] tnum transition-colors disabled:pointer-events-none disabled:text-line-strong",
                  isStart || isEnd
                    ? "bg-brand font-medium text-on-brand"
                    : inside
                    ? "text-ink"
                    : out
                    ? "text-muted-ink/55 hover:bg-soft"
                    : "text-ink hover:bg-soft"
                )}
              >
                {+d.slice(8)}
                {isToday && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute bottom-0.5 size-1 rounded-full",
                      isStart || isEnd ? "bg-on-brand" : "bg-brand"
                    )}
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function DateRangePicker() {
  const { filter, setFilter } = React.useContext(CallContext);
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"menu" | "calendar">("menu");
  const todayStr = toLocalDateKey(new Date());

  const [draftFrom, setDraftFrom] = React.useState(filter.startDateStr || "");
  const [draftTo, setDraftTo] = React.useState(filter.endDateStr || "");

  React.useEffect(() => {
    if (open) {
      setMode(filter.period === "custom" ? "calendar" : "menu");
      setDraftFrom(filter.startDateStr || "");
      setDraftTo(filter.endDateStr || "");
    }
  }, [open, filter.period, filter.startDateStr, filter.endDateStr]);

  const selectPreset = (period: Period) => {
    setFilter((prev) => ({
      ...prev,
      period,
      startDateStr: undefined,
      endDateStr: undefined,
    }));
    setOpen(false);
  };

  const applyCustom = () => {
    if (!draftFrom || !draftTo) return;
    setFilter((prev) => ({
      ...prev,
      period: "custom",
      startDateStr: draftFrom,
      endDateStr: draftTo,
    }));
    setOpen(false);
  };

  const label = getPeriodLabel(filter);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 text-[13px] font-medium text-ink shadow-card transition-colors hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand whitespace-nowrap"
        >
          <CalendarIcon className="size-3.5 text-muted-ink" strokeWidth={1.5} />
          <span className="tnum">{label}</span>
          <ChevronDown className="size-3.5 text-muted-ink" strokeWidth={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(
          "p-1.5 bg-card border border-line shadow-pop rounded-xl",
          mode === "calendar" ? "w-[280px] p-3" : "w-[200px]"
        )}
      >
        {mode === "menu" ? (
          <div className="flex flex-col">
            {PRESETS.filter((p) => p.group === 1).map((preset) => {
              const active = filter.period === preset.period;
              return (
                <button
                  key={preset.period}
                  type="button"
                  onClick={() => selectPreset(preset.period)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                    active
                      ? "bg-brand/[.08] font-medium text-ink"
                      : "text-ink-2 hover:bg-soft hover:text-ink"
                  )}
                >
                  <span>{preset.label}</span>
                  {active && <Check className="size-3.5 text-brand" strokeWidth={2} />}
                </button>
              );
            })}
            <div className="my-1 h-px bg-line" />
            {PRESETS.filter((p) => p.group === 2).map((preset) => {
              const active = filter.period === preset.period;
              return (
                <button
                  key={preset.period}
                  type="button"
                  onClick={() => selectPreset(preset.period)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                    active
                      ? "bg-brand/[.08] font-medium text-ink"
                      : "text-ink-2 hover:bg-soft hover:text-ink"
                  )}
                >
                  <span>{preset.label}</span>
                  {active && <Check className="size-3.5 text-brand" strokeWidth={2} />}
                </button>
              );
            })}
            <div className="my-1 h-px bg-line" />
            <button
              type="button"
              onClick={() => setMode("calendar")}
              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] text-ink-2 hover:bg-soft hover:text-ink transition-colors"
            >
              <span>Custom range…</span>
              <ChevronRight className="size-3.5 text-muted-ink" />
            </button>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setMode("menu")}
              className="mb-2 inline-flex items-center gap-1 text-[12px] font-medium text-muted-ink hover:text-ink transition-colors"
            >
              <ChevronLeft className="size-3.5" />
              Ranges
            </button>
            <RangeCalendar
              from={draftFrom}
              to={draftTo}
              max={todayStr}
              onChange={(f, t) => {
                setDraftFrom(f);
                setDraftTo(t);
              }}
            />
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
              <div className="min-w-0 text-[11.5px] text-muted-ink tnum truncate">
                {draftFrom && draftTo
                  ? `${formatShortDate(draftFrom)} – ${formatShortDate(draftTo)} · ${getDaysCount(draftFrom, draftTo)}d`
                  : draftFrom
                  ? `${formatShortDate(draftFrom)} – pick end`
                  : "Pick start date"}
              </div>
              <button
                type="button"
                disabled={!draftFrom || !draftTo}
                onClick={applyCustom}
                className="shrink-0 rounded-lg bg-brand px-3 py-1 text-[12px] font-medium text-on-brand disabled:opacity-35 transition-opacity"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
