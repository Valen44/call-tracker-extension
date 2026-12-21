import { useContext, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  Check,
  CircleDot,
  Minus,
} from "lucide-react";
import { toast } from "sonner";
import { type Call } from "@/types/Call";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import callService from "@/services/callService";
import dateService from "@/services/dateService";
import settingsService from "@/services/settingsService";
import { CallContext } from "@/dashboard/context/CallContext";
import {
  formatDuration,
  formatUsd,
  parseLocalDateKey,
  toLocalDateKey,
} from "@/dashboard/lib/metrics";
import { cn } from "@/lib/utils";

interface CallFormProps {
  call?: Call;
  onClose: React.Dispatch<React.SetStateAction<boolean>>;
  type: "create" | "edit";
}

type CallStatus = "serviced" | "notServiced" | "onGoing";

const pad2 = (n: number) => String(n).padStart(2, "0");

const toTimeInputValue = (date: Date, includeSeconds = false): string => {
  const base = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  return includeSeconds && date.getSeconds() > 0
    ? `${base}:${pad2(date.getSeconds())}`
    : base;
};

const combineDateAndTime = (dateKey: string, timeStr: string, addDays = 0): Date | null => {
  if (!dateKey || !timeStr) return null;
  const parts = timeStr.split(":").map(Number);
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return null;
  const [h, m, s = 0] = parts;
  const base = parseLocalDateKey(dateKey);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + addDays, h, m, s, 0);
};

const DURATION_PRESETS = [5, 10, 15, 30, 45, 60];
const AVAIL_PRESETS = [0, 60, 120, 300, 600];

export const CallForm = ({ call, onClose, type }: CallFormProps) => {
  const { reloadTable, colorMap, companyNames, filter } = useContext(CallContext);

  const initialDefaults = useMemo(() => {
    if (call) {
      const start = new Date(call.startTime);
      const end = call.endTime ? new Date(call.endTime) : null;
      const startKey = toLocalDateKey(start);
      const endKey = end ? toLocalDateKey(end) : startKey;
      const isOvernight = Boolean(end && endKey > startKey);
      return {
        company: call.company,
        dateKey: startKey,
        startStr: toTimeInputValue(start, true),
        endStr: end ? toTimeInputValue(end, true) : "",
        overnight: isOvernight,
        status: call.status as CallStatus,
        availableSec: call.available ?? 0,
      };
    }

    const now = new Date();
    now.setSeconds(0, 0);
    const defaultDateKey =
      filter.period === "custom" &&
      filter.startDateStr &&
      filter.endDateStr &&
      filter.startDateStr === filter.endDateStr
        ? filter.startDateStr
        : toLocalDateKey(now);
    const startDefault = new Date(now.getTime() - 15 * 60000);
    return {
      company: filter.companyName || companyNames[0] || "",
      dateKey: defaultDateKey,
      startStr: toTimeInputValue(startDefault),
      endStr: toTimeInputValue(now),
      overnight: toLocalDateKey(startDefault) !== toLocalDateKey(now),
      status: "serviced" as CallStatus,
      availableSec: 0,
    };
  }, [call, companyNames, filter]);

  const [company, setCompany] = useState(initialDefaults.company);
  const [dateKey, setDateKey] = useState(initialDefaults.dateKey);
  const [startStr, setStartStr] = useState(initialDefaults.startStr);
  const [endStr, setEndStr] = useState(initialDefaults.endStr);
  const [overnight, setOvernight] = useState(initialDefaults.overnight);
  const [status, setStatus] = useState<CallStatus>(initialDefaults.status);
  const [availableMin, setAvailableMin] = useState<string>(
    initialDefaults.availableSec > 0 ? String(Math.floor(initialDefaults.availableSec / 60)) : ""
  );
  const [availableSecRem, setAvailableSecRem] = useState<string>(
    initialDefaults.availableSec % 60 > 0 ? String(initialDefaults.availableSec % 60) : ""
  );
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [rateInfo, setRateInfo] = useState<{ rate: number; rounding: boolean }>({
    rate: 0,
    rounding: false,
  });

  // Sync company default once companyNames finish loading
  useEffect(() => {
    if (!company && companyNames.length > 0) {
      setCompany(filter.companyName || companyNames[0]);
    }
  }, [company, companyNames, filter.companyName]);

  // Load portal rate for selected company
  useEffect(() => {
    if (!company) return;
    let active = true;
    settingsService.getPortalRate(company).then((info) => {
      if (active) setRateInfo(info);
    });
    return () => {
      active = false;
    };
  }, [company]);

  // Compute start, end, duration, earnings live
  const computed = useMemo(() => {
    const start = combineDateAndTime(dateKey, startStr);
    const end =
      status !== "onGoing" && endStr
        ? combineDateAndTime(dateKey, endStr, overnight ? 1 : 0)
        : null;

    let seconds: number | null = null;
    let billedMinutes = 0;
    let earnings: number | null = null;

    if (start && end && end >= start) {
      const calc = dateService.calculateDuration(start, end, rateInfo.rounding);
      seconds = calc.seconds;
      billedMinutes = calc.minutes;
      if (status === "notServiced") {
        earnings = 0;
      } else {
        earnings = parseFloat((billedMinutes * rateInfo.rate).toFixed(2));
      }
    } else if (status === "notServiced") {
      earnings = 0;
    }

    const totalAvail =
      Math.max(0, Number(availableMin) || 0) * 60 +
      Math.max(0, Math.min(59, Number(availableSecRem) || 0));

    return { start, end, seconds, billedMinutes, earnings, totalAvail };
  }, [dateKey, startStr, endStr, overnight, status, rateInfo, availableMin, availableSecRem]);

  const applyDurationPreset = (minutes: number) => {
    const start = combineDateAndTime(dateKey, startStr);
    if (!start) return;
    const end = new Date(start.getTime() + minutes * 60000);
    setEndStr(toTimeInputValue(end, end.getSeconds() > 0));
    setOvernight(toLocalDateKey(end) > dateKey);
    if (status === "onGoing") setStatus("serviced");
    setFormError(null);
  };

  const applyAvailPreset = (seconds: number) => {
    setAvailableMin(seconds >= 60 ? String(Math.floor(seconds / 60)) : "");
    setAvailableSecRem(seconds % 60 > 0 ? String(seconds % 60) : "");
  };

  const handleEndTimeChange = (value: string) => {
    setEndStr(value);
    setFormError(null);
    // Automatically hint overnight if end time is earlier than start time
    if (value && startStr && value < startStr && !overnight) {
      setOvernight(true);
    } else if (value && startStr && value >= startStr && overnight) {
      setOvernight(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!company) {
      setFormError("Pick a portal for this call.");
      return;
    }
    if (!computed.start) {
      setFormError("Choose a valid date and start time.");
      return;
    }
    if (status !== "onGoing") {
      if (!computed.end) {
        setFormError("Enter an end time, or switch status to Live.");
        return;
      }
      if (computed.end < computed.start) {
        setFormError("End time must be after start time.");
        return;
      }
    }

    const callData: Call = {
      id: type === "create" || !call ? computed.start.getTime().toString() : call.id,
      company,
      startTime: computed.start.toISOString(),
      endTime: status !== "onGoing" && computed.end ? computed.end.toISOString() : undefined,
      duration: status !== "onGoing" ? computed.seconds ?? undefined : undefined,
      earnings:
        status === "notServiced"
          ? 0
          : status === "onGoing"
          ? undefined
          : computed.earnings ?? undefined,
      available: computed.totalAvail > 0 ? computed.totalAvail : undefined,
      status,
    };

    try {
      setSaving(true);
      await callService.saveCall(callData);
      toast.success(type === "create" ? "Call added" : "Call updated");
      reloadTable();
      onClose(false);
    } catch (err) {
      console.error("Failed to save call:", err);
      toast.error("Couldn't save call");
    } finally {
      setSaving(false);
    }
  };

  const activeDateObj = parseLocalDateKey(dateKey);
  const formattedDateLabel = activeDateObj.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const activePresetMinutes =
    computed.seconds !== null ? Math.round(computed.seconds / 60) : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Portal & Status */}
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-muted-ink">
            Portal
          </label>
          {companyNames.length > 0 && companyNames.length <= 4 ? (
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${companyNames.length}, minmax(0, 1fr))` }}>
              {companyNames.map((name) => {
                const active = company === name;
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setCompany(name);
                      setFormError(null);
                    }}
                    className={cn(
                      "inline-flex h-9 items-center justify-center gap-2 rounded-xl border text-[13px] font-medium transition-colors",
                      active
                        ? "border-brand/35 bg-brand/[.08] text-ink ring-1 ring-inset ring-brand/20"
                        : "border-line bg-soft/50 text-ink-2 hover:bg-soft hover:text-ink"
                    )}
                  >
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: colorMap[name] || "var(--brand)" }}
                    />
                    <span className="truncate">{name}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <Select value={company} onValueChange={setCompany}>
              <SelectTrigger className="h-9 w-full rounded-xl border-line bg-card text-[13px]">
                <SelectValue placeholder="Choose portal" />
              </SelectTrigger>
              <SelectContent>
                {companyNames.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-muted-ink">
            Status
          </label>
          <div className="grid grid-cols-3 rounded-xl border border-line bg-soft p-0.5">
            {(
              [
                { id: "serviced", label: "Serviced", icon: Check, iconClass: "text-money" },
                { id: "notServiced", label: "Not serviced", icon: Minus, iconClass: "text-down" },
                { id: "onGoing", label: "Live", icon: CircleDot, iconClass: "text-warn" },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = status === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStatus(opt.id);
                    setFormError(null);
                  }}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[9px] text-[12.5px] font-medium transition-colors whitespace-nowrap",
                    active ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
                  )}
                >
                  <Icon className={cn("size-3.5 shrink-0", opt.iconClass)} strokeWidth={2} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Date & Times */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[12px] font-medium text-muted-ink">When</label>
          <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 text-[12.5px] font-medium text-ink shadow-xs hover:bg-soft transition-colors tnum"
              >
                <CalendarIcon className="size-3.5 text-muted-ink" strokeWidth={1.5} />
                {formattedDateLabel}
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-0 rounded-xl border border-line shadow-pop">
              <Calendar
                mode="single"
                selected={activeDateObj}
                onSelect={(d) => {
                  if (d) {
                    setDateKey(toLocalDateKey(d));
                    setDatePopoverOpen(false);
                  }
                }}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div>
            <span className="mb-1 block text-[11px] text-muted-ink">Start</span>
            <input
              type="time"
              step="1"
              value={startStr}
              onChange={(e) => {
                setStartStr(e.target.value);
                setFormError(null);
              }}
              className="h-9 w-full rounded-xl border border-line bg-card px-3 tnum text-[13.5px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/50"
            />
          </div>

          <ArrowRight className="mt-5 size-4 text-muted-ink shrink-0" strokeWidth={1.5} />

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] text-muted-ink">End</span>
              {status !== "onGoing" && overnight && (
                <button
                  type="button"
                  onClick={() => setOvernight(false)}
                  className="text-[10.5px] font-medium text-brand hover:underline"
                  title="Click to set end on same day"
                >
                  +1 day
                </button>
              )}
            </div>
            {status === "onGoing" ? (
              <div className="flex h-9 w-full items-center justify-center rounded-xl border border-dashed border-warn/50 bg-warn/10 text-[12.5px] font-medium text-ink">
                In progress
              </div>
            ) : (
              <input
                type="time"
                step="1"
                value={endStr}
                onChange={(e) => handleEndTimeChange(e.target.value)}
                className="h-9 w-full rounded-xl border border-line bg-card px-3 tnum text-[13.5px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/50"
              />
            )}
          </div>
        </div>

        {/* Quick duration presets */}
        {status !== "onGoing" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {DURATION_PRESETS.map((mins) => {
              const label = mins === 60 ? "1h" : `${mins}m`;
              const active = activePresetMinutes === mins && computed.seconds !== null && computed.seconds % 60 === 0;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => applyDurationPreset(mins)}
                  className={cn(
                    "h-7 rounded-lg px-2.5 tnum text-[12px] font-medium transition-colors",
                    active
                      ? "bg-ink text-card"
                      : "bg-soft text-ink-2 hover:bg-line hover:text-ink"
                  )}
                >
                  +{label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Wait / Available time */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="text-[12px] font-medium text-muted-ink">
            Available wait <span className="font-normal">(optional)</span>
          </label>
          <span className="tnum text-[11.5px] text-muted-ink">
            {computed.totalAvail > 0 ? formatDuration(computed.totalAvail) : "None"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <input
                type="number"
                min={0}
                max={999}
                placeholder="0"
                value={availableMin}
                onChange={(e) => setAvailableMin(e.target.value)}
                className="h-8 w-[70px] rounded-lg border border-line bg-card pl-2.5 pr-7 tnum text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/50"
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-muted-ink">
                m
              </span>
            </div>
            <div className="relative">
              <input
                type="number"
                min={0}
                max={59}
                placeholder="0"
                value={availableSecRem}
                onChange={(e) => setAvailableSecRem(e.target.value)}
                className="h-8 w-[70px] rounded-lg border border-line bg-card pl-2.5 pr-6 tnum text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/50"
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-muted-ink">
                s
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 ml-auto">
            {AVAIL_PRESETS.map((sec) => {
              const active = computed.totalAvail === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => applyAvailPreset(sec)}
                  className={cn(
                    "h-7 rounded-md px-2 tnum text-[11.5px] font-medium transition-colors",
                    active
                      ? "bg-brand/12 text-ink ring-1 ring-inset ring-brand/25"
                      : "bg-soft text-muted-ink hover:text-ink"
                  )}
                >
                  {sec === 0 ? "0" : `${sec / 60}m`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Preview Summary */}
      <div className="rounded-xl border border-line bg-soft/70 px-3.5 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 tnum">
          <div>
            <div className="text-[11px] text-muted-ink">Duration</div>
            <div className="text-[14px] font-semibold text-ink">
              {status === "onGoing" ? "Live" : formatDuration(computed.seconds)}
            </div>
          </div>
          <div className="h-7 w-px bg-line" />
          <div>
            <div className="text-[11px] text-muted-ink">Rate</div>
            <div className="text-[13.5px] font-medium text-ink-2">
              {rateInfo.rate > 0 ? `${formatUsd(rateInfo.rate)}/min` : "—"}
            </div>
          </div>
        </div>

        <div className="text-right tnum">
          <div className="text-[11px] text-muted-ink">Earnings</div>
          <div
            className={cn(
              "text-[18px] font-semibold leading-tight tracking-[-0.02em]",
              status === "serviced" && (computed.earnings ?? 0) > 0
                ? "text-money"
                : "text-ink-2"
            )}
          >
            {status === "onGoing"
              ? "—"
              : computed.earnings !== null
              ? formatUsd(computed.earnings)
              : "—"}
          </div>
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-[12.5px] font-medium text-down">
          {formError}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => onClose(false)}
          className="h-9 rounded-xl border border-line bg-card px-4 text-[13px] font-medium text-ink-2 hover:bg-soft hover:text-ink transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="h-9 rounded-xl bg-ink px-4 text-[13px] font-medium text-card transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving…" : type === "create" ? "Add call" : "Save changes"}
        </button>
      </div>
    </form>
  );
};
