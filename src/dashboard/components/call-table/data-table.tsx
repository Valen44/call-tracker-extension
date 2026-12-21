import React from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  type SortingState,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { PhoneOff, Plus } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import settingsService from "@/services/settingsService";
import { DataTablePagination } from "./DataTablePagination";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  onAddCall: () => void;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  onAddCall,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);

  React.useEffect(() => {
    const loadSorting = () => {
      settingsService.loadSettings().then((setting) => {
        setSorting([{ id: "startTime", desc: setting.callSorting === "desc" }]);
      });
    };

    loadSorting();
    window.addEventListener("settingsUpdated", loadSorting);
    return () => window.removeEventListener("settingsUpdated", loadSorting);
  }, []);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    initialState: {
      pagination: { pageSize: 10 },
    },
    state: {
      sorting,
    },
  });

  return (
    <div className="flex flex-col flex-1">
      <div className="overflow-x-auto flex-1">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className="border-b border-line hover:bg-transparent"
              >
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-9 text-[11.5px] font-medium text-muted-ink whitespace-nowrap"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="border-b border-line last:border-b-0 transition-colors hover:bg-soft/60"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-2.5 text-[13px]">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="py-12">
                  <div className="flex flex-col items-center justify-center gap-2 text-center">
                    <div className="grid size-9 place-items-center rounded-xl bg-soft text-muted-ink">
                      <PhoneOff className="size-4" strokeWidth={1.5} />
                    </div>
                    <p className="text-[13.5px] font-medium text-ink-2">No calls found</p>
                    <p className="text-[12px] text-muted-ink">
                      Calls appear automatically from supported portals, or add one manually.
                    </p>
                    <button
                      type="button"
                      onClick={onAddCall}
                      className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-[12.5px] font-medium text-ink shadow-card hover:bg-soft transition-colors"
                    >
                      <Plus className="size-3.5" />
                      Add call
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} />
    </div>
  );
}
