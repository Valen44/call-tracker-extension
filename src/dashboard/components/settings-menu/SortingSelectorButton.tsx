import React from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type SortingSelectorButtonProps = {
  valueState: ["asc" | "desc", React.Dispatch<React.SetStateAction<"asc" | "desc">>];
};

export const SortingSelectorButton = ({ valueState }: SortingSelectorButtonProps) => {
  const [value, setValue] = valueState;

  return (
    <div className="inline-flex h-8 items-center rounded-lg bg-soft p-0.5 border border-line">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Oldest calls first"
            aria-pressed={value === "asc"}
            onClick={() => setValue("asc")}
            className={cn(
              "inline-flex h-full w-9 items-center justify-center rounded-[6px] transition-colors",
              value === "asc" ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
            )}
          >
            <ArrowUp className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Oldest first</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="Newest calls first"
            aria-pressed={value === "desc"}
            onClick={() => setValue("desc")}
            className={cn(
              "inline-flex h-full w-9 items-center justify-center rounded-[6px] transition-colors",
              value === "desc" ? "bg-card text-ink shadow-xs" : "text-muted-ink hover:text-ink"
            )}
          >
            <ArrowDown className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Newest first</TooltipContent>
      </Tooltip>
    </div>
  );
};
