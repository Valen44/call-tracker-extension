import { useState } from "react";
import {
  type CompanyBreakdownRow,
  formatDuration,
  formatInt,
  formatShare,
  formatUsd,
} from "../lib/metrics";
import { cn } from "@/lib/utils";

export const CompanyBreakdownCard = ({
  rows,
  selectedCompany,
  onSelectCompany,
}: {
  rows: CompanyBreakdownRow[];
  selectedCompany?: string;
  onSelectCompany: (company?: string) => void;
}) => {
  const [mode, setMode] = useState<"earnings" | "calls">("earnings");

  const maxVal = Math.max(
    0,
    ...rows.map((r) => (mode === "earnings" ? r.earnings : r.calls))
  );

  return (
    <div className="flex-1 rounded-2xl border border-line bg-card p-4 shadow-card flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h2 className="text-[14px] font-semibold text-ink">Portals</h2>
        <div
          className="inline-flex h-7 items-center rounded-md bg-soft p-0.5 border border-line"
          role="tablist"
          aria-label="Breakdown metric"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "earnings"}
            onClick={() => setMode("earnings")}
            className={cn(
              "h-full rounded-[4px] px-2 text-[11.5px] font-medium transition-colors",
              mode === "earnings" ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
            )}
          >
            $
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "calls"}
            onClick={() => setMode("calls")}
            className={cn(
              "h-full rounded-[4px] px-2 text-[11.5px] font-medium transition-colors",
              mode === "calls" ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
            )}
          >
            Calls
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-4 text-[12.5px] text-muted-ink">
          No portals configured
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {rows.map((row) => {
            const value = mode === "earnings" ? row.earnings : row.calls;
            const share = mode === "earnings" ? row.shareEarnings : row.shareCalls;
            const barPct = maxVal > 0 ? Math.max(value > 0 ? 2 : 0, (value / maxVal) * 100) : 0;
            const active = selectedCompany === row.name;

            return (
              <button
                key={row.name}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCompany(active ? undefined : row.name)}
                title={`${row.name}: ${formatUsd(row.earnings)} · ${row.calls} calls · ${formatDuration(row.duration)} · ${row.hourly > 0 ? `${formatUsd(row.hourly)}/h` : "—"}`}
                className={cn(
                  "group relative flex h-11 w-full items-center gap-2.5 rounded-[10px] px-2.5 pb-1.5 text-left text-[13.5px] transition-colors",
                  active
                    ? "bg-brand/[.07] ring-1 ring-inset ring-brand/20"
                    : "hover:bg-soft/70"
                )}
              >
                {/* 3px slim bottom share bar */}
                <span
                  aria-hidden
                  className="absolute inset-x-2.5 bottom-[5px] h-[3px] overflow-hidden rounded-full bg-line/70"
                >
                  <span
                    className={cn(
                      "absolute inset-y-0 left-0 rounded-full transition-[width,opacity] duration-300",
                      mode === "earnings" ? "bg-money" : "bg-brand",
                      active ? "opacity-100" : "opacity-75 group-hover:opacity-100"
                    )}
                    style={{ width: `${barPct}%` }}
                  />
                </span>

                <span className="relative flex min-w-0 flex-1 items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  <span
                    className={cn(
                      "truncate",
                      active ? "font-medium text-ink" : "text-ink-2"
                    )}
                  >
                    {row.name}
                  </span>
                </span>

                <span className="relative tnum font-medium text-ink">
                  {mode === "earnings" ? formatUsd(row.earnings) : formatInt(row.calls)}
                </span>
                <span className="relative w-10 text-right tnum text-[12px] text-muted-ink">
                  {formatShare(share)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
