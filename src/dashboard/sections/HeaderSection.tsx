import { useContext } from "react";
import { Coffee, Phone, Settings, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Period } from "@/services/callService";
import { CallContext } from "../context/CallContext";
import DateRangePicker from "../components/DateRangePicker";
import { cn } from "@/lib/utils";

const QUICK_PERIODS: { label: string; period: Period }[] = [
  { label: "Today", period: "today" },
  { label: "Week", period: "week" },
  { label: "Month", period: "month" },
  { label: "All", period: "allTime" },
];

export const HeaderSection = ({
  ongoingCount,
  onClickOngoing,
  settingsSlot,
}: {
  ongoingCount: number;
  onClickOngoing: () => void;
  settingsSlot: React.ReactNode;
}) => {
  const { filter, setFilter, companyNames, colorMap } = useContext(CallContext);

  const setPeriod = (period: Period) => {
    setFilter((prev) => ({
      ...prev,
      period,
      startDateStr: undefined,
      endDateStr: undefined,
    }));
  };

  const setCompany = (value: string) => {
    setFilter((prev) => ({
      ...prev,
      companyName: value === "all" ? undefined : value,
    }));
  };

  return (
    <header className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-card border border-line text-ink shadow-card">
          <Phone className="size-4" strokeWidth={1.6} />
        </div>
        <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-ink truncate">
          Call Dashboard
        </h1>

        {ongoingCount > 0 && (
          <button
            type="button"
            onClick={onClickOngoing}
            title="Show live calls in the table below"
            className="inline-flex items-center gap-1.5 rounded-full bg-warn/15 px-2.5 py-0.5 text-[12px] font-medium text-ink ring-1 ring-inset ring-warn/35 hover:bg-warn/25 transition-colors whitespace-nowrap"
          >
            <span className="size-1.5 rounded-full bg-warn live-dot" />
            <span className="tnum">{ongoingCount} live</span>
          </button>
        )}

        {filter.companyName && (
          <button
            type="button"
            onClick={() => setCompany("all")}
            title="Clear company filter"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-brand/[.08] px-2.5 py-0.5 text-[12px] font-medium text-ink ring-1 ring-inset ring-brand/25 hover:bg-brand/[.14] transition-colors whitespace-nowrap"
          >
            <span
              aria-hidden
              className="size-2 rounded-full"
              style={{ backgroundColor: colorMap[filter.companyName] || "var(--brand)" }}
            />
            <span>{filter.companyName}</span>
            <X className="size-3 text-muted-ink" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <div
          className="inline-flex h-8 max-w-full items-center rounded-lg bg-soft p-0.5 border border-line"
          role="tablist"
          aria-label="Quick date range"
        >
          {QUICK_PERIODS.map((item) => {
            const active = filter.period === item.period;
            return (
              <button
                key={item.period}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(item.period)}
                className={cn(
                  "h-full rounded-[6px] px-2.5 text-[12.5px] font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-card text-ink shadow-xs"
                    : "text-muted-ink hover:text-ink"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <DateRangePicker />

        <Select
          value={filter.companyName ?? "all"}
          onValueChange={setCompany}
        >
          <SelectTrigger className="h-8 w-[128px] sm:w-[140px] rounded-lg border-line bg-card text-[13px] font-medium text-ink shadow-card">
            <SelectValue placeholder="All portals" />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="all">All portals</SelectItem>
            {companyNames.map((name) => (
              <SelectItem key={name} value={name}>
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: colorMap[name] || "var(--brand)" }}
                  />
                  <span>{name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1.5">
          <a
            href="https://ko-fi.com/S6S31J8RFT"
            target="_blank"
            rel="noreferrer"
            title="Support on Ko-fi"
            aria-label="Support on Ko-fi"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-card text-ink-2 shadow-card transition-colors hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Coffee className="size-4" strokeWidth={1.5} />
          </a>
          {settingsSlot ?? (
            <span className="inline-flex size-8 items-center justify-center rounded-lg border border-line bg-card">
              <Settings className="size-4 text-muted-ink" />
            </span>
          )}
        </div>
      </div>
    </header>
  );
};
