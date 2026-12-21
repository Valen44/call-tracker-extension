import type { ColumnDef } from "@tanstack/react-table";
import { type Call } from "@/types/Call";
import { formatDuration, formatTime, formatUsd, toLocalDateKey } from "../../lib/metrics";
import { StatusBadge } from "../primitives";
import { ActionsDropDown } from "./ActionsDropDown";
import { DataTableColumnHeader } from "@/components/ui/DataTableColumnHeader";

export const createColumns = (colorMap: Record<string, string>): ColumnDef<Call>[] => [
  {
    accessorKey: "company",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Portal" className="pl-2" />
    ),
    cell: ({ row }) => {
      const company = row.getValue("company") as string;
      const color = colorMap[company] || "var(--brand)";
      return (
        <div className="flex items-center gap-2 pl-2">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span className="font-medium text-ink truncate max-w-[120px]">{company}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "startTime",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Date & time" />,
    cell: ({ row }) => {
      const start = row.original.startTime;
      const end = row.original.endTime;
      const status = row.original.status;
      return (
        <div className="tnum whitespace-nowrap">
          <span className="text-ink-2">{toLocalDateKey(start)}</span>
          <span className="mx-2 text-line-strong">·</span>
          <span className="font-medium text-ink">{formatTime(start)}</span>
          <span className="mx-1 text-muted-ink">–</span>
          <span className="text-ink-2">
            {end && status !== "onGoing" ? formatTime(end) : "now"}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} compact />,
  },
  {
    accessorKey: "duration",
    header: ({ column }) => (
      <div className="flex justify-end">
        <DataTableColumnHeader column={column} title="Duration" />
      </div>
    ),
    cell: ({ row }) => {
      const { status, duration } = row.original;
      const formatted = status !== "onGoing" ? formatDuration(duration) : "—";
      return <div className="text-right tnum text-ink-2">{formatted}</div>;
    },
  },
  {
    accessorKey: "available",
    header: ({ column }) => (
      <div className="flex justify-end">
        <DataTableColumnHeader column={column} title="Avail" />
      </div>
    ),
    cell: ({ row }) => {
      const available = row.original.available;
      return (
        <div className="text-right tnum text-muted-ink">
          {available && available > 0 ? formatDuration(available) : "—"}
        </div>
      );
    },
  },
  {
    accessorKey: "earnings",
    header: ({ column }) => (
      <div className="flex justify-end">
        <DataTableColumnHeader column={column} title="Earnings" />
      </div>
    ),
    cell: ({ row }) => {
      const { status, earnings } = row.original;
      if (status === "onGoing") {
        return <div className="text-right tnum text-muted-ink">—</div>;
      }
      if (status === "notServiced") {
        return <div className="text-right tnum text-muted-ink">$0.00</div>;
      }
      return (
        <div className="text-right tnum font-medium text-ink">
          {formatUsd(earnings ?? 0)}
        </div>
      );
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <ActionsDropDown call={row.original} />
      </div>
    ),
  },
];
