import { useContext, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { type Call } from "@/types/Call";
import { CallContext } from "../context/CallContext";
import { createColumns } from "../components/call-table/columns";
import { DataTable } from "../components/call-table/data-table";
import { CallDialog } from "../components/CallForm/CallDialog";
import { cn } from "@/lib/utils";

export type StatusFilter = "all" | "serviced" | "onGoing" | "notServiced";

export const CallsSection = ({
  calls,
  statusFilter,
  onStatusFilterChange,
}: {
  calls: Call[];
  statusFilter: StatusFilter;
  onStatusFilterChange: (status: StatusFilter) => void;
}) => {
  const { colorMap } = useContext(CallContext);
  const [openCreateDialog, setOpenCreateDialog] = useState(false);

  const columns = useMemo(() => createColumns(colorMap), [colorMap]);

  const counts = useMemo(() => {
    let serviced = 0;
    let onGoing = 0;
    let notServiced = 0;
    for (const c of calls) {
      if (c.status === "serviced") serviced += 1;
      else if (c.status === "onGoing") onGoing += 1;
      else if (c.status === "notServiced") notServiced += 1;
    }
    return { all: calls.length, serviced, onGoing, notServiced };
  }, [calls]);

  const visibleCalls = useMemo(() => {
    if (statusFilter === "all") return calls;
    return calls.filter((c) => c.status === statusFilter);
  }, [calls, statusFilter]);

  const tabs: { id: StatusFilter; label: string; count: number; warn?: boolean }[] = [
    { id: "all", label: "All", count: counts.all },
    { id: "serviced", label: "Serviced", count: counts.serviced },
    ...(counts.onGoing > 0 || statusFilter === "onGoing"
      ? [{ id: "onGoing" as const, label: "Live", count: counts.onGoing, warn: true }]
      : []),
    ...(counts.notServiced > 0 || statusFilter === "notServiced"
      ? [{ id: "notServiced" as const, label: "N-S", count: counts.notServiced }]
      : []),
  ];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-card shadow-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">Call log</h2>

          <div
            className="inline-flex h-7 items-center rounded-md bg-soft p-0.5 border border-line"
            role="tablist"
            aria-label="Filter calls by status"
          >
            {tabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusFilterChange(tab.id)}
                  className={cn(
                    "inline-flex h-full items-center gap-1 rounded-[4px] px-2 text-[11.5px] font-medium transition-colors whitespace-nowrap",
                    active ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
                  )}
                >
                  {tab.warn && (
                    <span className="size-1.5 rounded-full bg-warn live-dot" />
                  )}
                  <span>{tab.label}</span>
                  <span className="tnum text-muted-ink">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpenCreateDialog(true)}
          className="inline-flex h-7 items-center gap-1 rounded-lg bg-ink px-2.5 text-[12px] font-medium text-card transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Plus className="size-3.5" strokeWidth={2} />
          Add call
        </button>
      </div>

      <DataTable
        columns={columns}
        data={visibleCalls}
        onAddCall={() => setOpenCreateDialog(true)}
      />

      <CallDialog
        open={openCreateDialog}
        onOpenChange={setOpenCreateDialog}
        type="create"
      />
    </div>
  );
};
